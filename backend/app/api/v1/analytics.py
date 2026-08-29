from datetime import date, datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from app.core.database import get_db
from app.api.v1.auth import get_current_user
from app.models.user import User
from app.models.client import Client
from app.models.task import Task, TaskStatus, ComplianceCategory, TaskPriority
from app.schemas.analytics import KpiMetrics, ComplianceMatrixResponse, ComplianceMatrixRow, ComplianceCell

router = APIRouter(prefix="/analytics", tags=["Analytics"])

def apply_firm_scope(query, model, firm_id: Optional[str]):
    if firm_id:
        return query.filter(or_(model.firm_id == firm_id, model.firm_id.is_(None)))
    return query

@router.get("/kpis", response_model=KpiMetrics)
def get_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()
    current_month_start = datetime(today.year, today.month, 1, tzinfo=timezone.utc)

    # Scoped Clients Query
    clients_q = db.query(Client).filter(Client.is_active == True)
    clients_q = apply_firm_scope(clients_q, Client, current_user.firm_id)
    active_clients = clients_q.count()

    # Base tasks query scoped to firm
    base_tasks_q = db.query(Task)
    base_tasks_q = apply_firm_scope(base_tasks_q, Task, current_user.firm_id)

    due_today = base_tasks_q.filter(
        Task.due_date == today,
        Task.status != TaskStatus.FILED_DONE
    ).count()

    overdue = base_tasks_q.filter(
        Task.due_date < today,
        Task.status != TaskStatus.FILED_DONE
    ).count()

    # Time breakdowns
    current_quarter = (today.month - 1) // 3 + 1
    quarter_start_month = (current_quarter - 1) * 3 + 1
    current_quarter_start = datetime(today.year, quarter_start_month, 1, tzinfo=timezone.utc)

    # Indian Financial Year starts April 1st
    fy_year = today.year if today.month >= 4 else today.year - 1
    current_fy_start = datetime(fy_year, 4, 1, tzinfo=timezone.utc)

    completed_this_month = base_tasks_q.filter(
        Task.status == TaskStatus.FILED_DONE,
        Task.updated_at >= current_month_start
    ).count()

    completed_this_quarter = base_tasks_q.filter(
        Task.status == TaskStatus.FILED_DONE,
        Task.updated_at >= current_quarter_start
    ).count()

    completed_this_year = base_tasks_q.filter(
        Task.status == TaskStatus.FILED_DONE,
        Task.updated_at >= current_fy_start
    ).count()

    in_progress_count = base_tasks_q.filter(Task.status == TaskStatus.IN_PROGRESS).count()
    in_review_count = base_tasks_q.filter(Task.status == TaskStatus.REVIEW).count()

    # Team member performance breakdown
    users_q = db.query(User)
    if current_user.firm_id:
        users_q = users_q.filter(User.firm_id == current_user.firm_id)
    firm_users = users_q.all()

    team_perf = []
    for u in firm_users:
        u_tasks = base_tasks_q.filter(Task.assigned_user_id == u.id).all()
        total_assigned = len(u_tasks)
        u_completed = len([t for t in u_tasks if t.status == TaskStatus.FILED_DONE])
        u_prog = len([t for t in u_tasks if t.status == TaskStatus.IN_PROGRESS])
        u_rev = len([t for t in u_tasks if t.status == TaskStatus.REVIEW])
        comp_rate = (u_completed / total_assigned * 100) if total_assigned > 0 else 0.0

        team_perf.append({
            "id": u.id,
            "full_name": u.full_name,
            "role": u.role.value,
            "designation": u.designation or ("Lead Partner" if u.role.value == "admin" else "Associate"),
            "avatar_url": u.avatar_url,
            "assigned_count": total_assigned,
            "completed_count": u_completed,
            "in_progress_count": u_prog,
            "in_review_count": u_rev,
            "completion_rate_percent": round(comp_rate, 1),
        })

    # Category breakdown
    cat_query = db.query(Task.category, func.count(Task.id))
    cat_query = apply_firm_scope(cat_query, Task, current_user.firm_id)
    cat_counts = cat_query.group_by(Task.category).all()

    category_breakdown = {cat.value: count for cat, count in cat_counts}
    for cat in ComplianceCategory:
        if cat.value not in category_breakdown:
            category_breakdown[cat.value] = 0

    # Priority breakdown
    prio_query = db.query(Task.priority, func.count(Task.id)).filter(Task.status != TaskStatus.FILED_DONE)
    prio_query = apply_firm_scope(prio_query, Task, current_user.firm_id)
    prio_counts = prio_query.group_by(Task.priority).all()

    priority_breakdown = {prio.value: count for prio, count in prio_counts}
    for prio in TaskPriority:
        if prio.value not in priority_breakdown:
            priority_breakdown[prio.value] = 0

    return KpiMetrics(
        active_clients=active_clients,
        due_today=due_today,
        overdue_filings=overdue,
        completed_this_month=completed_this_month,
        completed_this_quarter=completed_this_quarter,
        completed_this_year=completed_this_year,
        in_progress_count=in_progress_count,
        in_review_count=in_review_count,
        category_breakdown=category_breakdown,
        priority_breakdown=priority_breakdown,
        team_performance=team_perf,
    )

@router.get("/compliance-matrix", response_model=ComplianceMatrixResponse)
def get_compliance_matrix(
    category: Optional[str] = Query(None, description="Category filter e.g. GST, ITR, TDS"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()
    # Build 6 chronological filing periods ending with current month
    periods = []
    for i in range(5, -1, -1):
        m = today.month - i
        y = today.year
        while m <= 0:
            m += 12
            y -= 1
        periods.append(f"{y}-{m:02d}")

    clients_q = db.query(Client).filter(Client.is_active == True)
    clients_q = apply_firm_scope(clients_q, Client, current_user.firm_id)
    clients = clients_q.order_by(Client.business_name.asc()).all()

    tasks_q = db.query(Task).filter(Task.filing_period.in_(periods))
    if category and isinstance(category, str):
        tasks_q = tasks_q.filter(Task.category == category)
    tasks_q = apply_firm_scope(tasks_q, Task, current_user.firm_id)
    tasks = tasks_q.all()

    # Map (client_id, period) -> task
    tasks_map = {}
    for t in tasks:
        key = (t.client_id, t.filing_period)
        if key not in tasks_map or t.priority == TaskPriority.HIGH:
            tasks_map[key] = t

    categories = ["GST", "ITR", "TDS", "ROC", "BOOKKEEPING", "AUDIT"]
    rows = []

    for client in clients:
        cells = {}
        for p in periods:
            task = tasks_map.get((client.id, p))
            if task:
                is_overdue = task.status != TaskStatus.FILED_DONE and task.due_date < today
                cells[p] = ComplianceCell(
                    task_id=task.id,
                    category=task.category,
                    filing_period=task.filing_period or p,
                    status=task.status,
                    due_date=str(task.due_date),
                    is_overdue=is_overdue
                )
            else:
                cells[p] = None

        rows.append(ComplianceMatrixRow(
            client_id=client.id,
            client_name=client.business_name,
            gstin=client.gstin,
            pan=client.pan,
            cells=cells
        ))

    return ComplianceMatrixResponse(
        periods=periods,
        categories=categories,
        rows=rows
    )

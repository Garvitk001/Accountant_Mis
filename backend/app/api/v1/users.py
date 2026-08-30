from typing import List, Optional
from datetime import datetime, timezone, timedelta, date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import desc, or_
from app.core.database import get_db
from app.core.security import verify_password, get_password_hash
from app.api.v1.auth import get_current_user, require_admin, require_manager
from app.models.user import User, UserRole
from app.models.task import Task, TaskStatus
from app.models.remark import TaskRemark
from app.schemas.user import (
    UserOut,
    UserCreate,
    UserProfileUpdate,
    UserPasswordUpdate,
    UserAdminUpdate,
    TeamMemberStats,
    TeamManagementResponse,
    ActivityLogItem,
)
from app.schemas.task import TaskOut

router = APIRouter(prefix="/users", tags=["Users"])

def apply_user_firm_scope(query, current_user: User):
    if current_user.firm_id:
        return query.filter(or_(User.firm_id == current_user.firm_id, User.firm_id.is_(None)))
    return query

@router.get("", response_model=List[UserOut])
def list_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(User).filter(User.is_active == True)
    query = apply_user_firm_scope(query, current_user)
    users = query.order_by(User.full_name.asc()).all()
    return users

import os
import shutil
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File

AVATARS_DIR = Path("backend/uploads/avatars")

@router.put("/profile", response_model=UserOut)
def update_profile(
    profile_in: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    update_data = profile_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(current_user, field, value)

    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/profile-picture", response_model=UserOut)
async def upload_profile_picture(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    AVATARS_DIR.mkdir(parents=True, exist_ok=True)
    ext = Path(file.filename or "").suffix.lower()
    if ext not in [".jpg", ".jpeg", ".png", ".webp", ".svg"]:
        raise HTTPException(status_code=400, detail="Invalid image format. Supported formats: JPG, PNG, WEBP, SVG.")

    new_filename = f"avatar_{current_user.id}_{uuid.uuid4().hex[:8]}{ext}"
    dest_path = AVATARS_DIR / new_filename

    with open(dest_path, "wb") as f_out:
        shutil.copyfileobj(file.file, f_out)

    avatar_relative_url = f"/uploads/avatars/{new_filename}"
    current_user.avatar_url = avatar_relative_url
    db.commit()
    db.refresh(current_user)
    return current_user

@router.put("/password")
def change_password(
    password_in: UserPasswordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(password_in.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    current_user.hashed_password = get_password_hash(password_in.new_password)
    db.commit()
    return {"message": "Password changed successfully"}

@router.get("/team-stats", response_model=TeamManagementResponse)
def get_team_management_stats(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_manager),
):
    # Fetch all users scoped to this firm
    users_q = db.query(User)
    users_q = apply_user_firm_scope(users_q, admin_user)
    users = users_q.all()

    # Fetch all tasks scoped to this firm
    tasks_q = db.query(Task)
    if admin_user.firm_id:
        tasks_q = tasks_q.filter(or_(Task.firm_id == admin_user.firm_id, Task.firm_id.is_(None)))
    tasks = tasks_q.all()

    members_stats: List[TeamMemberStats] = []
    for u in users:
        u_tasks = [t for t in tasks if t.assigned_user_id == u.id]
        u_completed = len([t for t in u_tasks if t.status == TaskStatus.FILED_DONE])
        u_in_progress = len([t for t in u_tasks if t.status == TaskStatus.IN_PROGRESS])
        u_review = len([t for t in u_tasks if t.status == TaskStatus.REVIEW])

        stats_item = TeamMemberStats(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            role=u.role,
            is_active=u.is_active,
            phone=u.phone,
            city=u.city,
            designation=u.designation,
            avatar_url=u.avatar_url,
            assigned_tasks_count=len(u_tasks),
            in_progress_count=u_in_progress,
            review_count=u_review,
            completed_count=u_completed,
        )
        members_stats.append(stats_item)

    # Recent firm activity logs
    task_ids = [t.id for t in tasks]
    remarks = []
    if task_ids:
        remarks = (
            db.query(TaskRemark)
            .options(
                joinedload(TaskRemark.user),
                joinedload(TaskRemark.task).joinedload(Task.client)
            )
            .filter(TaskRemark.task_id.in_(task_ids))
            .order_by(desc(TaskRemark.created_at))
            .limit(50)
            .all()
        )

    recent_activities = [
        ActivityLogItem(
            id=r.id,
            timestamp=r.created_at.replace(tzinfo=timezone.utc) if r.created_at and r.created_at.tzinfo is None else r.created_at,
            user_id=r.user_id,
            user_name=r.user.full_name if r.user else "Staff",
            user_role=r.user.role.value if r.user else "staff",
            user_avatar=r.user.avatar_url if r.user else None,
            task_id=r.task_id,
            task_title=r.task.title if r.task else "Task",
            client_name=r.task.client.business_name if (r.task and r.task.client) else "Client",
            action_type="remark",
            description=r.remark
        )
        for r in remarks
    ]

    return TeamManagementResponse(
        members=members_stats,
        recent_activities=recent_activities
    )

from app.models.audit import AuditLog

@router.get("/audit-trail", response_model=List[ActivityLogItem])
def get_full_audit_trail(
    user_id: Optional[str] = Query(None, description="Filter by team member ID"),
    days: Optional[int] = Query(None, description="Filter by past N days (1, 7, 15, 30)"),
    start_date: Optional[date] = Query(None, description="Custom start date"),
    end_date: Optional[date] = Query(None, description="Custom end date"),
    category: Optional[str] = Query(None, description="Filter by compliance category"),
    client_id: Optional[str] = Query(None, description="Filter by client/firm"),
    search: Optional[str] = Query(None, description="Search keyword"),
    limit: int = Query(250, le=1000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tasks_q = db.query(Task)
    if current_user.firm_id:
        tasks_q = tasks_q.filter(or_(Task.firm_id == current_user.firm_id, Task.firm_id.is_(None)))
    if category:
        tasks_q = tasks_q.filter(Task.category == category)
    if client_id:
        tasks_q = tasks_q.filter(Task.client_id == client_id)

    tasks = tasks_q.all()
    task_ids = [t.id for t in tasks]

    items: List[ActivityLogItem] = []

    # 1. Collect Task Remarks and Status Transitions
    if task_ids:
        remarks_q = (
            db.query(TaskRemark)
            .options(
                joinedload(TaskRemark.user),
                joinedload(TaskRemark.task).joinedload(Task.client)
            )
            .filter(TaskRemark.task_id.in_(task_ids))
        )

        if user_id:
            remarks_q = remarks_q.filter(TaskRemark.user_id == user_id)

        now_utc = datetime.now(timezone.utc)
        if days:
            cutoff = now_utc - timedelta(days=days)
            remarks_q = remarks_q.filter(TaskRemark.created_at >= cutoff)
        else:
            if start_date:
                start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
                remarks_q = remarks_q.filter(TaskRemark.created_at >= start_dt)
            if end_date:
                end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)
                remarks_q = remarks_q.filter(TaskRemark.created_at <= end_dt)

        if search:
            search_fmt = f"%{search.strip()}%"
            remarks_q = remarks_q.filter(TaskRemark.remark.ilike(search_fmt))

        remarks = remarks_q.order_by(desc(TaskRemark.created_at)).limit(limit).all()

        for r in remarks:
            items.append(
                ActivityLogItem(
                    id=r.id,
                    timestamp=r.created_at.replace(tzinfo=timezone.utc) if r.created_at and r.created_at.tzinfo is None else r.created_at,
                    user_id=r.user_id,
                    user_name=r.user.full_name if r.user else "Staff",
                    user_role=r.user.role.value if r.user else "staff",
                    user_avatar=r.user.avatar_url if r.user else None,
                    task_id=r.task_id,
                    task_title=r.task.title if r.task else "Task",
                    client_name=r.task.client.business_name if (r.task and r.task.client) else "Client",
                    action_type="stage_change" if "Status updated" in r.remark or "Stage" in r.remark else "remark",
                    description=r.remark
                )
            )

    # 2. Collect Client and Task mutations from AuditLog
    audits_q = (
        db.query(AuditLog)
        .options(joinedload(AuditLog.user))
        .filter(AuditLog.event_type.in_([
            "TASK_CREATED", "TASK_DELETED", "CLIENT_CREATED", "CLIENT_UPDATED", "CLIENT_DELETED", "DOCUMENT_UPLOADED", "DOCUMENT_DELETED"
        ]))
    )

    if user_id:
        audits_q = audits_q.filter(AuditLog.user_id == user_id)

    now_utc = datetime.now(timezone.utc)
    if days:
        cutoff = now_utc - timedelta(days=days)
        audits_q = audits_q.filter(AuditLog.created_at >= cutoff)
    else:
        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time()).replace(tzinfo=timezone.utc)
            audits_q = audits_q.filter(AuditLog.created_at >= start_dt)
        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time()).replace(tzinfo=timezone.utc)
            audits_q = audits_q.filter(AuditLog.created_at <= end_dt)

    if search:
        search_fmt = f"%{search.strip()}%"
        audits_q = audits_q.filter(AuditLog.description.ilike(search_fmt))

    audits = audits_q.order_by(desc(AuditLog.created_at)).limit(limit).all()

    for a in audits:
        items.append(
            ActivityLogItem(
                id=a.id,
                timestamp=a.created_at.replace(tzinfo=timezone.utc) if a.created_at and a.created_at.tzinfo is None else a.created_at,
                user_id=a.user_id,
                user_name=a.user.full_name if a.user else "System Admin",
                user_role=a.user.role.value if a.user else "admin",
                user_avatar=a.user.avatar_url if a.user else None,
                task_id=None,
                task_title=None,
                client_name=None,
                action_type=a.event_type.lower(),
                description=a.description
            )
        )

    items.sort(key=lambda x: x.timestamp, reverse=True)
    return items[:limit]

@router.get("/{user_id}/tasks", response_model=List[TaskOut])
def get_user_tasks(
    user_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_manager),
):
    tasks_q = (
        db.query(Task)
        .options(joinedload(Task.client), joinedload(Task.assigned_user))
        .filter(Task.assigned_user_id == user_id)
    )
    if admin_user.firm_id:
        tasks_q = tasks_q.filter(or_(Task.firm_id == admin_user.firm_id, Task.firm_id.is_(None)))
    
    tasks = tasks_q.order_by(Task.due_date.asc()).all()
    return tasks

@router.put("/{user_id}", response_model=UserOut)
def update_team_member(
    user_id: str,
    user_in: UserAdminUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_manager),
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Team member not found")

    if admin_user.firm_id and target_user.firm_id and target_user.firm_id != admin_user.firm_id:
        raise HTTPException(status_code=403, detail="Unauthorized access to user from another practice")

    update_data = user_in.model_dump(exclude_unset=True)

    if "password" in update_data and update_data["password"]:
        target_user.hashed_password = get_password_hash(update_data.pop("password"))
    elif "password" in update_data:
        update_data.pop("password")

    if "email" in update_data and update_data["email"]:
        new_email = update_data["email"].lower().strip()
        existing = db.query(User).filter(User.email == new_email, User.id != user_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email is already used by another member")
        target_user.email = new_email
        update_data.pop("email")

    for field, val in update_data.items():
        setattr(target_user, field, val)

    db.commit()
    db.refresh(target_user)
    return target_user

@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_team_member(
    user_in: UserCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_manager),
):
    existing = db.query(User).filter(User.email == user_in.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    new_user = User(
        firm_id=admin_user.firm_id,
        email=user_in.email.lower().strip(),
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name.strip(),
        role=user_in.role,
        is_active=True,
        phone=user_in.phone.strip() if user_in.phone else None,
        city=user_in.city.strip() if user_in.city else None,
        designation=user_in.designation.strip() if user_in.designation else None,
        avatar_url=user_in.avatar_url if user_in.avatar_url else None,
        bio=user_in.bio if user_in.bio else None,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

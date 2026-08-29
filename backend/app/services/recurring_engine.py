import calendar
from datetime import date, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.client import Client
from app.models.task import Task, TaskPriority, TaskStatus, ComplianceCategory
from app.models.template import ComplianceTemplate, RecurrenceFrequency

DEFAULT_TEMPLATES = [
    {
        "name": "TDS Payment / Challan 281",
        "category": ComplianceCategory.TDS,
        "frequency": RecurrenceFrequency.MONTHLY,
        "due_day_of_month": 7,
        "applicable_months": list(range(1, 13)),
    },
    {
        "name": "GSTR-1 Monthly Return",
        "category": ComplianceCategory.GST,
        "frequency": RecurrenceFrequency.MONTHLY,
        "due_day_of_month": 11,
        "applicable_months": list(range(1, 13)),
    },
    {
        "name": "GSTR-3B Summary Return",
        "category": ComplianceCategory.GST,
        "frequency": RecurrenceFrequency.MONTHLY,
        "due_day_of_month": 20,
        "applicable_months": list(range(1, 13)),
    },
    {
        "name": "Monthly Bookkeeping & Bank Recon",
        "category": ComplianceCategory.BOOKKEEPING,
        "frequency": RecurrenceFrequency.MONTHLY,
        "due_day_of_month": 15,
        "applicable_months": list(range(1, 13)),
    },
    {
        "name": "Quarterly Advance Tax Payment",
        "category": ComplianceCategory.ITR,
        "frequency": RecurrenceFrequency.QUARTERLY,
        "due_day_of_month": 15,
        "applicable_months": [6, 9, 12, 3],  # June, Sept, Dec, March
    },
    {
        "name": "ROC Annual Return (AOC-4 & MGT-7)",
        "category": ComplianceCategory.ROC,
        "frequency": RecurrenceFrequency.YEARLY,
        "due_day_of_month": 30,
        "applicable_months": [10],  # October
    },
    {
        "name": "Statutory / Tax Audit Filing",
        "category": ComplianceCategory.AUDIT,
        "frequency": RecurrenceFrequency.YEARLY,
        "due_day_of_month": 30,
        "applicable_months": [9],  # September
    },
]

def init_default_templates(db: Session):
    existing_count = db.query(ComplianceTemplate).count()
    if existing_count == 0:
        for tpl_data in DEFAULT_TEMPLATES:
            tpl = ComplianceTemplate(**tpl_data)
            db.add(tpl)
        db.commit()

def calculate_due_date(filing_period: str, due_day: int) -> date:
    """
    filing_period can be 'YYYY-MM' (e.g. '2026-08') or 'Q1-2026' or 'FY2025-26'.
    For monthly compliances (e.g. for period 2026-08), due date is in the NEXT month (e.g. 2026-09-11).
    """
    try:
        if "-" in filing_period and len(filing_period.split("-")) == 2:
            parts = filing_period.split("-")
            if parts[0].isdigit() and parts[1].isdigit():
                year = int(parts[0])
                month = int(parts[1])
                # next month
                if month == 12:
                    due_year = year + 1
                    due_month = 1
                else:
                    due_year = year
                    due_month = month + 1
                
                max_days = calendar.monthrange(due_year, due_month)[1]
                actual_day = min(due_day, max_days)
                return date(due_year, due_month, actual_day)
    except Exception:
        pass
    
    # Fallback to today + 15 days
    return date.today() + timedelta(days=15)

def generate_recurring_compliance_tasks(
    db: Session,
    filing_period: str,
    template_ids: Optional[List[int]] = None,
    client_ids: Optional[List[str]] = None,
    firm_id: Optional[str] = None,
) -> int:
    init_default_templates(db)

    query = db.query(ComplianceTemplate)
    if template_ids:
        query = query.filter(ComplianceTemplate.id.in_(template_ids))
    templates = query.all()

    clients_query = db.query(Client).filter(Client.is_active == True)
    if firm_id:
        clients_query = clients_query.filter(Client.firm_id == firm_id)
    if client_ids:
        clients_query = clients_query.filter(Client.id.in_(client_ids))
    clients = clients_query.all()

    # Parse month number from filing_period if applicable
    period_month = None
    if "-" in filing_period:
        try:
            period_month = int(filing_period.split("-")[1])
        except (ValueError, IndexError):
            pass

    created_count = 0

    for client in clients:
        for template in templates:
            # Check applicable months
            if period_month is not None and template.applicable_months:
                if period_month not in template.applicable_months:
                    continue

            # Skip GST tasks if client has no GSTIN
            if template.category == ComplianceCategory.GST and not client.gstin:
                continue

            # Check if task already exists for this client + title + period
            existing_task = db.query(Task).filter(
                Task.client_id == client.id,
                Task.title == f"{template.name} ({filing_period})",
                Task.filing_period == filing_period,
            ).first()

            if existing_task:
                continue

            due_date = calculate_due_date(filing_period, template.due_day_of_month)
            today = date.today()
            days_left = (due_date - today).days
            if days_left <= 3:
                calc_priority = TaskPriority.HIGH
            elif days_left <= 7:
                calc_priority = TaskPriority.MEDIUM
            else:
                calc_priority = TaskPriority.LOW

            task = Task(
                firm_id=client.firm_id or firm_id,
                client_id=client.id,
                title=f"{template.name} ({filing_period})",
                category=template.category,
                priority=calc_priority,
                status=TaskStatus.PENDING_DOCUMENTS,
                received_date=today,
                due_date=due_date,
                filing_period=filing_period,
                notes=f"Auto-generated statutory compliance task for {filing_period}",
            )
            db.add(task)
            created_count += 1

    db.commit()
    return created_count

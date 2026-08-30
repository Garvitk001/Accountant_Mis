from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload
from app.core.database import get_db
from app.api.v1.auth import get_current_user, require_manager
from app.models.user import User, UserRole
from app.models.firm import Firm
from app.models.client import Client
from app.models.task import Task
from app.models.audit import AuditLog

router = APIRouter(prefix="/firms", tags=["Practice Firms"])

class FirmUpdate(BaseModel):
    name: Optional[str] = None
    frn: Optional[str] = None
    address: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    website: Optional[str] = None

@router.get("/my-firm")
def get_my_firm_details(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.firm_id:
        raise HTTPException(status_code=404, detail="No practice firm associated with this account.")

    firm = db.query(Firm).filter(Firm.id == current_user.firm_id).first()
    if not firm:
        raise HTTPException(status_code=404, detail="Practice firm record not found.")

    return {
        "id": firm.id,
        "name": firm.name,
        "frn": getattr(firm, "frn", None) or "124890W",
        "address": getattr(firm, "address", None) or "Floor 14, Commercial Business Towers, Mumbai - 400021",
        "email": getattr(firm, "email", None) or "compliance@apexaccounting.io",
        "phone": firm.phone or "+91 22 6789 0000",
        "city": firm.city or "Mumbai Office",
        "website": getattr(firm, "website", None) or "https://apexaccounting.io",
        "created_at": firm.created_at.isoformat() if firm.created_at else None,
    }

@router.put("/my-firm")
def update_my_firm_details(
    firm_in: FirmUpdate,
    current_user: User = Depends(require_manager),
    db: Session = Depends(get_db),
):
    if not current_user.firm_id:
        raise HTTPException(status_code=404, detail="No practice firm associated with this account.")

    firm = db.query(Firm).filter(Firm.id == current_user.firm_id).first()
    if not firm:
        raise HTTPException(status_code=404, detail="Practice firm not found.")

    update_dict = firm_in.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(firm, k, v)

    audit = AuditLog(
        user_id=current_user.id,
        event_type="FIRM_PROFILE_UPDATED",
        description=f"Updated Practice Firm Profile ('{firm.name}') by {current_user.full_name} ({current_user.role.value})"
    )
    db.add(audit)
    db.commit()
    db.refresh(firm)

    return {
        "message": "Practice firm profile updated successfully",
        "firm": {
            "id": firm.id,
            "name": firm.name,
            "frn": getattr(firm, "frn", None),
            "address": getattr(firm, "address", None),
            "email": getattr(firm, "email", None),
            "phone": firm.phone,
            "city": firm.city,
            "website": getattr(firm, "website", None),
        }
    }

@router.get("/my-firm/backup")
def export_my_firm_backup(
    current_user: User = Depends(require_manager),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """
    Generates a complete, isolated data snapshot of the requesting Practice Manager / Co-Manager's FIRM ONLY.
    Strictly excludes data from other practices.
    """
    if not current_user.firm_id:
        raise HTTPException(status_code=400, detail="No practice firm associated with this user.")

    firm = db.query(Firm).filter(Firm.id == current_user.firm_id).first()
    if not firm:
        raise HTTPException(status_code=404, detail="Practice firm not found.")

    # 1. Firm Clients
    clients = db.query(Client).filter(Client.firm_id == firm.id).order_by(Client.business_name.asc()).all()
    clients_data = []
    for c in clients:
        clients_data.append({
            "id": c.id,
            "business_name": c.business_name,
            "trade_name": c.trade_name,
            "pan": c.pan,
            "gstin": c.gstin,
            "contact_person": c.contact_person,
            "email": c.email,
            "phone": c.phone,
            "city": c.city,
            "state": c.state,
            "is_active": c.is_active,
            "notes": c.notes,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        })

    # 2. Firm Tasks & Filings
    tasks = (
        db.query(Task)
        .options(joinedload(Task.client), joinedload(Task.assigned_user))
        .filter(Task.firm_id == firm.id)
        .order_by(Task.due_date.asc())
        .all()
    )
    tasks_data = []
    for t in tasks:
        tasks_data.append({
            "id": t.id,
            "title": t.title,
            "client_business_name": t.client.business_name if t.client else "Unassigned",
            "client_pan": t.client.pan if t.client else None,
            "client_gstin": t.client.gstin if t.client else None,
            "category": t.category.value if hasattr(t.category, "value") else str(t.category),
            "status": t.status.value if hasattr(t.status, "value") else str(t.status),
            "priority": t.priority.value if hasattr(t.priority, "value") else str(t.priority),
            "due_date": str(t.due_date) if t.due_date else None,
            "filing_period": t.filing_period,
            "form_name": t.form_name,
            "arn_ack_number": t.arn_ack_number,
            "assigned_to": t.assigned_user.full_name if t.assigned_user else "Unassigned",
            "created_at": t.created_at.isoformat() if t.created_at else None,
        })

    # 3. Practice Team Roster
    team_members = db.query(User).filter(User.firm_id == firm.id).order_by(User.full_name.asc()).all()
    team_data = []
    for tm in team_members:
        team_data.append({
            "id": tm.id,
            "full_name": tm.full_name,
            "email": tm.email,
            "role": tm.role.value if hasattr(tm.role, "value") else str(tm.role),
            "designation": tm.designation or ("Practice Manager" if tm.role == UserRole.ADMIN else "Team Member"),
            "phone": tm.phone,
            "city": tm.city,
            "is_active": tm.is_active,
            "created_at": tm.created_at.isoformat() if tm.created_at else None,
        })

    # 4. Audit Trail (Firm Scoped)
    audits = (
        db.query(AuditLog)
        .options(joinedload(AuditLog.user))
        .filter(AuditLog.user_id.in_([u.id for u in team_members]))
        .order_by(AuditLog.created_at.desc())
        .limit(300)
        .all()
    )
    audits_data = []
    for a in audits:
        audits_data.append({
            "id": a.id,
            "timestamp": a.created_at.isoformat() if a.created_at else None,
            "event_type": a.event_type,
            "performed_by": a.user.full_name if a.user else "System",
            "user_role": a.user.role.value if (a.user and hasattr(a.user.role, "value")) else "staff",
            "description": a.description,
        })

    now_utc = datetime.now(timezone.utc)

    # Log security event
    backup_audit = AuditLog(
        user_id=current_user.id,
        event_type="FIRM_DATA_BACKUP_EXPORTED",
        description=f"Exported offline practice backup dossier for '{firm.name}' by {current_user.full_name} ({current_user.role.value})"
    )
    db.add(backup_audit)
    db.commit()

    return {
        "version": "2.0-FIRM-COMPLIANCE-VAULT",
        "format": "JSON_STANDARDIZED_PRACTICE_EXPORT",
        "export_metadata": {
            "exported_at": now_utc.isoformat(),
            "exported_at_formatted": now_utc.strftime("%d %B %Y at %I:%M %p UTC"),
            "exported_by_user": current_user.full_name,
            "exported_by_email": current_user.email,
            "exported_by_role": current_user.role.value if hasattr(current_user.role, "value") else str(current_user.role),
            "total_clients": len(clients_data),
            "total_tasks": len(tasks_data),
            "total_team_members": len(team_data),
            "total_audit_records": len(audits_data),
        },
        "firm": {
            "id": firm.id,
            "legal_name": firm.name,
            "frn": getattr(firm, "frn", None) or "124890W",
            "address": getattr(firm, "address", None) or "Floor 14, Commercial Business Towers, Mumbai - 400021",
            "email": getattr(firm, "email", None) or "compliance@apexaccounting.io",
            "phone": firm.phone or "+91 22 6789 0000",
            "city": firm.city or "Mumbai Office",
            "website": getattr(firm, "website", None) or "https://apexaccounting.io",
            "created_at": firm.created_at.isoformat() if firm.created_at else None,
        },
        "clients": clients_data,
        "tasks": tasks_data,
        "team": team_data,
        "audit_trail": audits_data,
    }

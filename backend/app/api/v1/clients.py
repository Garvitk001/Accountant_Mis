from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from app.core.database import get_db
from app.api.v1.auth import get_current_user, require_admin, require_manager
from app.models.user import User
from app.models.client import Client
from app.models.task import Task
from app.schemas.client import ClientCreate, ClientUpdate, ClientOut
from app.schemas.task import TaskOut

router = APIRouter(prefix="/clients", tags=["Clients"])

def apply_firm_scope(query, model, firm_id: Optional[str]):
    if firm_id:
        return query.filter(model.firm_id == firm_id)
    return query

@router.get("", response_model=List[ClientOut])
def get_clients(
    search: Optional[str] = Query(None, description="Search by business name, trade name, GSTIN, or PAN"),
    is_active: Optional[bool] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Client)
    query = apply_firm_scope(query, Client, current_user.firm_id)

    if is_active is not None:
        query = query.filter(Client.is_active == is_active)
    if search:
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Client.business_name.ilike(search_fmt),
                Client.trade_name.ilike(search_fmt),
                Client.gstin.ilike(search_fmt),
                Client.pan.ilike(search_fmt),
                Client.contact_person.ilike(search_fmt),
            )
        )
    clients = query.order_by(Client.business_name.asc()).offset(skip).limit(limit).all()
    return clients

from app.models.audit import AuditLog
from app.models.user import User, UserRole

@router.post("", response_model=ClientOut, status_code=status.HTTP_201_CREATED)
def create_client(
    client_in: ClientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager),
):
    # Enforce mandatory email verification for practice admins (except initial demo admin)
    if current_user.role == UserRole.ADMIN and not current_user.is_email_verified and current_user.email != "admin@camis.in":
        raise HTTPException(
            status_code=403,
            detail="Please verify your administrator email address with the 6-digit OTP code before creating client profiles."
        )

    # Check duplicate GSTIN or PAN scoped to this firm
    if client_in.gstin:
        existing_gstin_q = db.query(Client).filter(Client.gstin == client_in.gstin)
        existing_gstin = apply_firm_scope(existing_gstin_q, Client, current_user.firm_id).first()
        if existing_gstin:
            raise HTTPException(status_code=400, detail="A client with this GSTIN already exists in your practice.")
    if client_in.pan:
        existing_pan_q = db.query(Client).filter(Client.pan == client_in.pan)
        existing_pan = apply_firm_scope(existing_pan_q, Client, current_user.firm_id).first()
        if existing_pan:
            raise HTTPException(status_code=400, detail="A client with this PAN already exists in your practice.")

    client = Client(firm_id=current_user.firm_id, **client_in.model_dump())
    db.add(client)

    audit_entry = AuditLog(
        user_id=current_user.id,
        event_type="CLIENT_CREATED",
        description=f"Created client firm: '{client.business_name}' (PAN: {client.pan}, GSTIN: {client.gstin or 'N/A'}) by {current_user.full_name}"
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(client)
    return client

@router.get("/{client_id}", response_model=ClientOut)
def get_client(
    client_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Client).filter(Client.id == client_id)
    client = apply_firm_scope(query, Client, current_user.firm_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client

@router.get("/{client_id}/tasks", response_model=List[TaskOut])
def get_client_tasks(
    client_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    client_query = db.query(Client).filter(Client.id == client_id)
    client = apply_firm_scope(client_query, Client, current_user.firm_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    tasks_query = db.query(Task).filter(Task.client_id == client_id)
    tasks = apply_firm_scope(tasks_query, Task, current_user.firm_id).order_by(Task.due_date.desc()).all()
    return tasks

@router.put("/{client_id}", response_model=ClientOut)
def update_client(
    client_id: str,
    client_in: ClientUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_manager),
):
    query = db.query(Client).filter(Client.id == client_id)
    client = apply_firm_scope(query, Client, admin_user.firm_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    update_data = client_in.model_dump(exclude_unset=True)

    if "gstin" in update_data and update_data["gstin"] and update_data["gstin"] != client.gstin:
        existing_q = db.query(Client).filter(Client.gstin == update_data["gstin"], Client.id != client_id)
        existing = apply_firm_scope(existing_q, Client, admin_user.firm_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Another client with this GSTIN already exists in your practice.")

    if "pan" in update_data and update_data["pan"] and update_data["pan"] != client.pan:
        existing_q = db.query(Client).filter(Client.pan == update_data["pan"], Client.id != client_id)
        existing = apply_firm_scope(existing_q, Client, admin_user.firm_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Another client with this PAN already exists in your practice.")

    for field, val in update_data.items():
        setattr(client, field, val)

    audit_entry = AuditLog(
        user_id=admin_user.id,
        event_type="CLIENT_UPDATED",
        description=f"Updated details for client: '{client.business_name}' by {admin_user.full_name}"
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(client)
    return client

@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_client(
    client_id: str,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_manager),
):
    query = db.query(Client).filter(Client.id == client_id)
    client = apply_firm_scope(query, Client, admin_user.firm_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    client_name = client.business_name
    audit_entry = AuditLog(
        user_id=admin_user.id,
        event_type="CLIENT_DELETED",
        description=f"Deleted client profile: '{client_name}' by {admin_user.full_name}"
    )
    db.add(audit_entry)
    db.delete(client)
    db.commit()
    return None

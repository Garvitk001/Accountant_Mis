import os
import shutil
import uuid
from typing import List, Optional
from datetime import date, datetime, timezone
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, desc, asc
from app.core.database import get_db
from app.api.v1.auth import get_current_user, require_admin
from app.models.user import User, UserRole
from app.models.client import Client
from app.models.task import Task, TaskStatus, TaskPriority, ComplianceCategory
from app.models.remark import TaskRemark
from app.models.document import TaskDocument
from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskStatusUpdate,
    TaskOut,
    TaskDetailOut,
    TaskRemarkCreate,
    TaskRemarkOut,
    TaskDocumentOut,
    RecurringTaskGenerateRequest,
    RecurringTaskGenerateResponse,
)
from app.services.recurring_engine import generate_recurring_compliance_tasks

router = APIRouter(prefix="/tasks", tags=["Tasks"])

UPLOAD_DIR = Path("backend/uploads/tasks")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

def apply_task_firm_scope(query, current_user: User):
    if current_user.firm_id:
        return query.filter(or_(Task.firm_id == current_user.firm_id, Task.firm_id.is_(None)))
    return query

def calculate_task_priority(due_date: date, received_date: Optional[date] = None) -> TaskPriority:
    today = date.today()
    days_left = (due_date - today).days

    if days_left <= 3:
        return TaskPriority.HIGH
    elif days_left <= 7:
        return TaskPriority.MEDIUM
    else:
        return TaskPriority.LOW

@router.get("", response_model=List[TaskOut])
def get_tasks(
    status: Optional[TaskStatus] = Query(None),
    category: Optional[ComplianceCategory] = Query(None),
    priority: Optional[TaskPriority] = Query(None),
    assigned_user_id: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    filing_period: Optional[str] = Query(None),
    due_date_from: Optional[date] = Query(None),
    due_date_to: Optional[date] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Task).options(
        joinedload(Task.client),
        joinedload(Task.assigned_user),
        joinedload(Task.remarks),
        joinedload(Task.documents),
    )
    query = apply_task_firm_scope(query, current_user)

    if status:
        query = query.filter(Task.status == status)
    if category:
        query = query.filter(Task.category == category)
    if priority:
        query = query.filter(Task.priority == priority)
    if assigned_user_id:
        query = query.filter(Task.assigned_user_id == assigned_user_id)
    if client_id:
        query = query.filter(Task.client_id == client_id)
    if filing_period:
        query = query.filter(Task.filing_period == filing_period)
    if due_date_from:
        query = query.filter(Task.due_date >= due_date_from)
    if due_date_to:
        query = query.filter(Task.due_date <= due_date_to)
    if search:
        s = f"%{search}%"
        query = query.join(Task.client).filter(
            or_(
                Task.title.ilike(s),
                Task.notes.ilike(s),
                Client.business_name.ilike(s),
                Client.gstin.ilike(s),
                Client.pan.ilike(s),
            )
        )

    tasks = query.order_by(asc(Task.due_date)).all()
    for t in tasks:
        t.remarks_count = len(t.remarks) if t.remarks else 0
        t.documents_count = len(t.documents) if t.documents else 0

    return tasks

@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    check_user_email_verified(current_user)
    # Validate client exists within current practice
    client_q = db.query(Client).filter(Client.id == task_in.client_id)
    client = apply_firm_scope(client_q, Client, current_user.firm_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Selected client firm not found in your practice")

    task = Task(firm_id=current_user.firm_id, **task_in.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)

    audit = AuditLog(
        user_id=current_user.id,
        event_type="TASK_CREATED",
        description=f"Created task: '{task.title}' for client '{client.business_name}' by {current_user.full_name}"
    )
    db.add(audit)
    db.commit()

    task.remarks_count = 0
    task.documents_count = 0
    return task

@router.get("/{task_id}", response_model=TaskOut)
def get_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = (
        db.query(Task)
        .options(
            joinedload(Task.client),
            joinedload(Task.assigned_user),
            joinedload(Task.remarks).joinedload(TaskRemark.user),
            joinedload(Task.documents)
        )
        .filter(Task.id == task_id)
    )
    task = apply_firm_scope(query, Task, current_user.firm_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    task.remarks_count = len(task.remarks) if task.remarks else 0
    task.documents_count = len(task.documents) if task.documents else 0
    return task

@router.put("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: str,
    task_in: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    check_user_email_verified(current_user)
    query = (
        db.query(Task)
        .options(joinedload(Task.client), joinedload(Task.assigned_user))
        .filter(Task.id == task_id)
    )
    task = apply_firm_scope(query, Task, current_user.firm_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    update_data = task_in.model_dump(exclude_unset=True)

    # Workflow Guardrail: Only Practice Manager or Co-Manager can approve to 'filed_done'
    if "status" in update_data and update_data["status"] == TaskStatus.FILED_DONE:
        if current_user.role not in (UserRole.ADMIN, UserRole.CO_MANAGER):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Permission Denied: Only Practice Managers and Co-Managers can mark tasks as Filed/Done."
            )

    for field, val in update_data.items():
        setattr(task, field, val)

    db.commit()
    db.refresh(task)
    task.remarks_count = db.query(TaskRemark).filter(TaskRemark.task_id == task.id).count()
    task.documents_count = db.query(TaskDocument).filter(TaskDocument.task_id == task.id).count()
    return task

@router.patch("/{task_id}/status", response_model=TaskOut)
def update_task_status(
    task_id: str,
    status_update: TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    check_user_email_verified(current_user)
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if status_update.status == TaskStatus.FILED_DONE and current_user.role not in (UserRole.ADMIN, UserRole.CO_MANAGER):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission Denied: Only Practice Managers and Co-Managers can mark tasks as Filed/Done."
        )

    old_status = task.status
    task.status = status_update.status

    remark_text = status_update.remark
    if not remark_text:
        stage_names = {
            TaskStatus.PENDING_DOCUMENTS: "Pending Documents",
            TaskStatus.IN_PROGRESS: "In Progress",
            TaskStatus.REVIEW: "Under Review / Sign-off",
            TaskStatus.FILED_DONE: "Filed & Done (Manager Approved)"
        }
        remark_text = f"Status updated from '{stage_names.get(old_status, old_status.value)}' to '{stage_names.get(task.status, task.status.value)}' by {current_user.full_name}"

    remark = TaskRemark(
        task_id=task.id,
        user_id=current_user.id,
        remark=remark_text,
    )
    db.add(remark)
    db.commit()
    db.refresh(task)
    task.remarks_count = db.query(TaskRemark).filter(TaskRemark.task_id == task.id).count()
    task.documents_count = db.query(TaskDocument).filter(TaskDocument.task_id == task.id).count()
    return task

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager),
):
    check_user_email_verified(current_user)
    task = db.query(Task).options(joinedload(Task.client)).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    task_title = task.title
    client_name = task.client.business_name if task.client else "Client"

    audit = AuditLog(
        user_id=current_user.id,
        event_type="TASK_DELETED",
        description=f"Deleted compliance task: '{task_title}' (Client: {client_name}) by {current_user.full_name}"
    )
    db.add(audit)
    db.delete(task)
    db.commit()
    return None

@router.post("/{task_id}/remarks", response_model=TaskRemarkOut)
def add_task_remark(
    task_id: str,
    remark_in: TaskRemarkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    check_user_email_verified(current_user)
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    remark = TaskRemark(
        task_id=task.id,
        user_id=current_user.id,
        remark=remark_in.remark.strip(),
    )
    db.add(remark)
    db.commit()
    db.refresh(remark)
    return remark

# --- Document Upload & Sharing Endpoints ---

@router.post("/{task_id}/documents", response_model=TaskDocumentOut)
async def upload_task_document(
    task_id: str,
    file: Optional[UploadFile] = File(None),
    filename: Optional[str] = Form(None),
    file_size: Optional[int] = Form(None),
    file_size_formatted: Optional[str] = Form(None),
    content_type: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    check_user_email_verified(current_user)
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    doc_id = str(uuid.uuid4())
    save_filename = ""
    saved_path = ""
    size_bytes = 0
    size_str = "0 KB"
    mime_type = "application/octet-stream"

    if file:
        save_filename = file.filename or f"doc_{doc_id}.bin"
        ext = Path(save_filename).suffix
        stored_name = f"{doc_id}_{save_filename}"
        dest = UPLOAD_DIR / stored_name
        with open(dest, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        size_bytes = dest.stat().st_size
        size_str = f"{size_bytes / 1024:.1f} KB" if size_bytes < 1024 * 1024 else f"{size_bytes / (1024 * 1024):.2f} MB"
        saved_path = str(dest)
        mime_type = file.content_type or "application/octet-stream"
    else:
        save_filename = filename or f"Document_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.pdf"
        size_bytes = file_size or 245000
        size_str = file_size_formatted or f"{size_bytes / 1024:.1f} KB"
        mime_type = content_type or "application/pdf"
        dest = UPLOAD_DIR / f"{doc_id}_{save_filename}"
        dest.write_text(f"Mock document content for {save_filename}\nUploaded by {current_user.full_name}")
        saved_path = str(dest)

    doc = TaskDocument(
        id=doc_id,
        task_id=task.id,
        firm_id=current_user.firm_id or task.firm_id,
        uploaded_by_id=current_user.id,
        filename=save_filename,
        file_path=saved_path,
        file_size=size_bytes,
        file_size_formatted=size_str,
        content_type=mime_type,
        notes=notes,
    )
    db.add(doc)

    doc_audit = AuditLog(
        user_id=current_user.id,
        event_type="DOCUMENT_UPLOADED",
        description=f"Uploaded document '{save_filename}' ({size_str}) to task '{task.title}' by {current_user.full_name}"
    )
    db.add(doc_audit)
    db.commit()
    db.refresh(doc)
    return doc

    doc_remark = TaskRemark(
        task_id=task.id,
        user_id=current_user.id,
        remark=f"📎 Document uploaded by {current_user.full_name}: '{save_filename}' ({size_str})",
    )
    db.add(doc_remark)

    db.commit()
    db.refresh(doc)
    return doc

@router.get("/{task_id}/documents", response_model=List[TaskDocumentOut])
def get_task_documents(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    docs = (
        db.query(TaskDocument)
        .options(joinedload(TaskDocument.uploaded_by))
        .filter(TaskDocument.task_id == task_id)
        .order_by(desc(TaskDocument.created_at))
        .all()
    )
    return docs

@router.get("/documents/{doc_id}/download")
def download_task_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(TaskDocument).filter(TaskDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    file_path = Path(doc.file_path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Physical file not found on server")

    return FileResponse(
        path=str(file_path),
        filename=doc.filename,
        media_type=doc.content_type,
    )

@router.post("/generate-recurring", response_model=RecurringTaskGenerateResponse)
def trigger_recurring_tasks(
    req: Optional[RecurringTaskGenerateRequest] = None,
    filing_period: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    target_period = (req.filing_period if req and req.filing_period else None) or filing_period or datetime.now(timezone.utc).strftime("%Y-%m")
    template_ids = req.template_ids if req else None
    client_ids = req.client_ids if req else None

    count = generate_recurring_compliance_tasks(
        db=db,
        filing_period=target_period,
        template_ids=template_ids,
        client_ids=client_ids,
        firm_id=admin_user.firm_id,
    )
    return {
        "tasks_created": count,
        "period": target_period,
        "message": f"Successfully generated {count} recurring compliance tasks for period {target_period}."
    }

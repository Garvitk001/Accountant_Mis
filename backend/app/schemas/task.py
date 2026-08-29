from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.task import TaskPriority, TaskStatus, ComplianceCategory
from app.schemas.client import ClientOut
from app.schemas.user import UserOut

class TaskRemarkCreate(BaseModel):
    remark: str = Field(..., min_length=1)

class TaskRemarkOut(BaseModel):
    id: str
    task_id: str
    user_id: str
    remark: str
    created_at: datetime
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True

class TaskDocumentCreate(BaseModel):
    filename: str
    file_size: int = 0
    file_size_formatted: Optional[str] = "0 KB"
    content_type: Optional[str] = "application/octet-stream"
    notes: Optional[str] = None

class TaskDocumentOut(BaseModel):
    id: str
    task_id: str
    uploaded_by_id: Optional[str] = None
    filename: str
    file_size: int
    file_size_formatted: str
    content_type: str
    notes: Optional[str] = None
    created_at: datetime
    uploaded_by: Optional[UserOut] = None

    class Config:
        from_attributes = True

class TaskBase(BaseModel):
    client_id: str
    assigned_user_id: Optional[str] = None
    title: str
    category: ComplianceCategory
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.PENDING_DOCUMENTS
    received_date: Optional[date] = None
    due_date: date
    filing_period: Optional[str] = None  # e.g., "2026-08" or "Q1-2026"
    notes: Optional[str] = None

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    client_id: Optional[str] = None
    assigned_user_id: Optional[str] = None
    title: Optional[str] = None
    category: Optional[ComplianceCategory] = None
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    received_date: Optional[date] = None
    due_date: Optional[date] = None
    filing_period: Optional[str] = None
    notes: Optional[str] = None

class TaskStatusUpdate(BaseModel):
    status: TaskStatus
    remark: Optional[str] = None

class TaskOut(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime
    client: Optional[ClientOut] = None
    assigned_user: Optional[UserOut] = None
    remarks_count: Optional[int] = 0
    documents_count: Optional[int] = 0

    class Config:
        from_attributes = True

class TaskDetailOut(TaskOut):
    remarks: List[TaskRemarkOut] = []
    documents: List[TaskDocumentOut] = []

class RecurringTaskGenerateRequest(BaseModel):
    filing_period: str = Field(..., description="Target filing period, e.g. '2026-08' or 'Q1-2026'")
    template_ids: Optional[List[int]] = None
    client_ids: Optional[List[str]] = None

class RecurringTaskGenerateResponse(BaseModel):
    tasks_created: int
    period: str
    message: str

import uuid
from datetime import datetime, timezone, date
import enum
from sqlalchemy import Column, String, Date, DateTime, Enum as SAEnum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

class TaskPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

class TaskStatus(str, enum.Enum):
    PENDING_DOCUMENTS = "pending_documents"
    IN_PROGRESS = "in_progress"
    REVIEW = "review"
    FILED_DONE = "filed_done"

class ComplianceCategory(str, enum.Enum):
    GST = "GST"
    ITR = "ITR"
    TDS = "TDS"
    ROC = "ROC"
    BOOKKEEPING = "BOOKKEEPING"
    AUDIT = "AUDIT"
    PAYROLL = "PAYROLL"
    INTERNAL_AUDIT = "INTERNAL_AUDIT"
    ADVISORY = "ADVISORY"
    CUSTOMS_FEMA = "CUSTOMS_FEMA"
    TRANSFER_PRICING = "TRANSFER_PRICING"
    MSME_BANKING = "MSME_BANKING"
    OTHER = "OTHER"

class Task(Base):
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    firm_id = Column(String(36), ForeignKey("firms.id", ondelete="CASCADE"), nullable=True, index=True)
    client_id = Column(String(36), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    category = Column(SAEnum(ComplianceCategory, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True)
    priority = Column(SAEnum(TaskPriority, values_callable=lambda x: [e.value for e in x]), default=TaskPriority.MEDIUM, nullable=False)
    status = Column(SAEnum(TaskStatus, values_callable=lambda x: [e.value for e in x]), default=TaskStatus.PENDING_DOCUMENTS, nullable=False, index=True)
    received_date = Column(Date, default=lambda: date.today(), nullable=True)
    due_date = Column(Date, nullable=False, index=True)
    filing_period = Column(String(20), nullable=True, index=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), nullable=False)

    firm = relationship("Firm", back_populates="tasks")
    client = relationship("Client", back_populates="tasks")
    assigned_user = relationship("User", back_populates="tasks")
    remarks = relationship("TaskRemark", back_populates="task", cascade="all, delete-orphan", order_by="desc(TaskRemark.created_at)")
    documents = relationship("TaskDocument", back_populates="task", cascade="all, delete-orphan", order_by="desc(TaskDocument.created_at)")

import enum
from sqlalchemy import Column, Integer, String, Enum as SAEnum, JSON
from app.core.database import Base
from app.models.task import ComplianceCategory

class RecurrenceFrequency(str, enum.Enum):
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    YEARLY = "yearly"

class ComplianceTemplate(Base):
    __tablename__ = "compliance_templates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    category = Column(SAEnum(ComplianceCategory, values_callable=lambda x: [e.value for e in x]), nullable=False)
    frequency = Column(SAEnum(RecurrenceFrequency, values_callable=lambda x: [e.value for e in x]), nullable=False)
    due_day_of_month = Column(Integer, nullable=False)  # e.g., 11 for GSTR-1, 20 for GSTR-3B, 7 for TDS
    applicable_months = Column(JSON, default=list(range(1, 13)), nullable=False)

from typing import List, Dict, Optional, Any
from pydantic import BaseModel
from app.models.task import ComplianceCategory, TaskStatus

class TeamPerformanceItem(BaseModel):
    id: str
    full_name: str
    role: str
    designation: Optional[str] = None
    avatar_url: Optional[str] = None
    assigned_count: int
    completed_count: int
    in_progress_count: int
    in_review_count: int
    completion_rate_percent: float

class KpiMetrics(BaseModel):
    active_clients: int
    due_today: int
    overdue_filings: int
    completed_this_month: int
    completed_this_quarter: int
    completed_this_year: int
    in_progress_count: int
    in_review_count: int
    category_breakdown: Dict[str, int]
    priority_breakdown: Dict[str, int]
    team_performance: List[TeamPerformanceItem] = []

class ComplianceCell(BaseModel):
    task_id: Optional[str] = None
    category: ComplianceCategory
    filing_period: str
    status: Optional[TaskStatus] = None
    due_date: Optional[str] = None
    is_overdue: bool = False

class ComplianceMatrixRow(BaseModel):
    client_id: str
    client_name: str
    gstin: Optional[str] = None
    pan: Optional[str] = None
    cells: Dict[str, Optional[ComplianceCell]] = {}

class ComplianceMatrixResponse(BaseModel):
    periods: List[str]
    categories: List[str]
    rows: List[ComplianceMatrixRow]

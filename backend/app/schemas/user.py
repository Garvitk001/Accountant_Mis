from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field
from app.models.user import UserRole

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.STAFF
    is_active: bool = True
    is_email_verified: bool = False
    is_phone_verified: bool = False
    phone: Optional[str] = None
    city: Optional[str] = None
    designation: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    designation: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None

class UserPasswordUpdate(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)

class UserAdminUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    designation: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    password: Optional[str] = None

class UserOut(UserBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class TokenData(BaseModel):
    user_id: Optional[str] = None

class TeamMemberStats(BaseModel):
    id: str
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    phone: Optional[str] = None
    city: Optional[str] = None
    designation: Optional[str] = None
    avatar_url: Optional[str] = None
    assigned_tasks_count: int = 0
    in_progress_count: int = 0
    review_count: int = 0
    completed_count: int = 0

class ActivityLogItem(BaseModel):
    id: str
    timestamp: datetime
    user_id: Optional[str] = None
    user_name: str = "Staff"
    user_role: str = "staff"
    user_avatar: Optional[str] = None
    task_id: Optional[str] = None
    task_title: Optional[str] = None
    client_name: Optional[str] = None
    action_type: str = "remark"  # 'remark', 'stage_change', 'created', 'deleted', 'client_mutation'
    description: str

class TeamManagementResponse(BaseModel):
    members: List[TeamMemberStats]
    recent_activities: List[ActivityLogItem]

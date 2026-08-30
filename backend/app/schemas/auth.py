from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, EmailStr
from app.schemas.user import UserOut

class RegisterRequest(BaseModel):
    firm_name: str = Field(..., min_length=2, description="Accounting / Tax Advisory Firm Name")
    full_name: str = Field(..., min_length=2, description="Principal Accountant Full Name")
    email: EmailStr = Field(..., description="Official Email Address")
    password: str = Field(..., min_length=6, description="Account Password")
    phone: Optional[str] = Field(None, description="Mobile / WhatsApp Number for 2FA OTP")
    city: Optional[str] = Field(None, description="City / Jurisdiction")
    designation: Optional[str] = Field("Principal Accountant & Practice Head", description="Professional Designation")

class PhoneLoginRequest(BaseModel):
    phone: str = Field(..., description="Registered Phone/Mobile Number")
    password: str = Field(..., description="User Password")

class OTPRequest(BaseModel):
    identifier: str = Field(..., description="Registered Email or Phone number")

class OTPResponse(BaseModel):
    identifier: str
    message: str
    expires_in_seconds: int = 300

class OTPVerifyRequest(BaseModel):
    identifier: str = Field(..., description="Registered Email or Phone number")
    otp: str = Field(..., min_length=6, max_length=6, description="6-digit OTP code")

class VerifyEmailRequest(BaseModel):
    email: EmailStr = Field(..., description="Email address to verify")
    otp_or_token: str = Field(..., min_length=6, description="6-digit verification code or token")

class VerifyEmailResponse(BaseModel):
    message: str
    is_verified: bool
    user: Optional[UserOut] = None

class PhoneOTPRequest(BaseModel):
    phone: str = Field(..., min_length=10, description="Mobile number to verify")

class PhoneOTPVerify(BaseModel):
    phone: str = Field(..., min_length=10, description="Mobile number")
    otp: str = Field(..., min_length=6, max_length=6, description="6-digit SMS verification code")

class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(..., description="Registered Email or Phone number for password reset")

class ForgotPasswordReset(BaseModel):
    identifier: str = Field(..., description="Registered Email or Phone number")
    otp: str = Field(..., min_length=6, max_length=6, description="6-digit verification code")
    new_password: str = Field(..., min_length=6, description="New secure password")

class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(..., description="JWT Refresh Token")

class AuthResponse(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    user: UserOut

class AuditLogOut(BaseModel):
    id: str
    user_id: Optional[str] = None
    event_type: str
    description: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator

GSTIN_REGEX = r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$"
PAN_REGEX = r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$"

class ClientBase(BaseModel):
    business_name: str
    trade_name: Optional[str] = None
    gstin: Optional[str] = None
    pan: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    is_active: bool = True

    @field_validator("gstin", mode="before")
    @classmethod
    def validate_gstin(cls, v):
        if not v:
            return None
        v = str(v).strip().upper()
        if not re.match(GSTIN_REGEX, v):
            raise ValueError("Invalid GSTIN format. Expected 15-character alphanumeric (e.g. 27AAAAA0000A1Z5)")
        return v

    @field_validator("pan", mode="before")
    @classmethod
    def validate_pan(cls, v):
        if not v:
            return None
        v = str(v).strip().upper()
        if not re.match(PAN_REGEX, v):
            raise ValueError("Invalid PAN format. Expected 10-character alphanumeric (e.g. ABCDE1234F)")
        return v

class ClientCreate(ClientBase):
    pass

class ClientUpdate(BaseModel):
    business_name: Optional[str] = None
    trade_name: Optional[str] = None
    gstin: Optional[str] = None
    pan: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None

    @field_validator("gstin", mode="before")
    @classmethod
    def validate_gstin(cls, v):
        if not v:
            return None
        v = str(v).strip().upper()
        if not re.match(GSTIN_REGEX, v):
            raise ValueError("Invalid GSTIN format.")
        return v

    @field_validator("pan", mode="before")
    @classmethod
    def validate_pan(cls, v):
        if not v:
            return None
        v = str(v).strip().upper()
        if not re.match(PAN_REGEX, v):
            raise ValueError("Invalid PAN format.")
        return v

class ClientOut(ClientBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

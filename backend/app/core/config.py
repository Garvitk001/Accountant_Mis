import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Accountant MIS Platform"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "super-secret-key-for-jwt-signing-ca-mis-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    DATABASE_URL: str = "sqlite:///./accountant_mis.db"

    # Mail & SMS Dispatch Settings
    RESEND_API_KEY: str = ""
    FAST2SMS_API_KEY: str = ""
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = "mis.system.alerts@gmail.com"
    SMTP_PASSWORD: str = ""
    EMAILS_FROM_EMAIL: str = "mis.system.alerts@gmail.com"
    EMAILS_FROM_NAME: str = "Tax & Audit MIS"

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()

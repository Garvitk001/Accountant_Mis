from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.clients import router as clients_router
from app.api.v1.tasks import router as tasks_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.dev_console import router as dev_router
from app.api.v1.firms import router as firms_router
from app.core.logging_config import setup_dev_logging
from app.services.recurring_engine import init_default_templates
from app.core.database import SessionLocal

# Initialize developer telemetry and logging buffer
setup_dev_logging()

from sqlalchemy import text

# Create DB tables
Base.metadata.create_all(bind=engine)

import os
from pathlib import Path
from fastapi.staticfiles import StaticFiles

# Apply Automated Schema Migrations (Ensures new columns exist in PostgreSQL without manual SQL)
def apply_schema_migrations():
    try:
        with engine.connect() as conn:
            dialect = engine.dialect.name
            if dialect in ("postgresql", "postgres"):
                statements = [
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_email_verified BOOLEAN DEFAULT FALSE;",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_phone_verified BOOLEAN DEFAULT FALSE;",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS scheduled_permanent_delete_at TIMESTAMP;",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS designation VARCHAR(100);",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;",
                    "ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;",
                    "ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'co_manager';",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS phone VARCHAR(50);",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS city VARCHAR(100);",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS frn VARCHAR(50);",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS address VARCHAR(500);",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS email VARCHAR(255);",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS website VARCHAR(255);",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;",
                    "ALTER TABLE firms ADD COLUMN IF NOT EXISTS scheduled_permanent_delete_at TIMESTAMP;",
                ]
                for stmt in statements:
                    try:
                        conn.execute(text(stmt))
                        conn.commit()
                    except Exception as ex:
                        pass
            elif dialect == "sqlite":
                # For local SQLite, check columns
                result = conn.execute(text("PRAGMA table_info(users);")).fetchall()
                existing_cols = [row[1] for row in result]
                if "is_email_verified" not in existing_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN is_email_verified BOOLEAN DEFAULT 0;"))
                if "is_phone_verified" not in existing_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN is_phone_verified BOOLEAN DEFAULT 0;"))
                if "is_deleted" not in existing_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN is_deleted BOOLEAN DEFAULT 0;"))
                if "deleted_at" not in existing_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN deleted_at DATETIME;"))
                if "scheduled_permanent_delete_at" not in existing_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN scheduled_permanent_delete_at DATETIME;"))

                f_result = conn.execute(text("PRAGMA table_info(firms);")).fetchall()
                f_existing_cols = [row[1] for row in f_result]
                if "is_deleted" not in f_existing_cols:
                    conn.execute(text("ALTER TABLE firms ADD COLUMN is_deleted BOOLEAN DEFAULT 0;"))
                if "deleted_at" not in f_existing_cols:
                    conn.execute(text("ALTER TABLE firms ADD COLUMN deleted_at DATETIME;"))
                if "scheduled_permanent_delete_at" not in f_existing_cols:
                    conn.execute(text("ALTER TABLE firms ADD COLUMN scheduled_permanent_delete_at DATETIME;"))
                conn.commit()
    except Exception as e:
        print(f"Schema migration note: {e}")

apply_schema_migrations()

# Initialize templates and ensure demo accounts exist
try:
    with SessionLocal() as db:
        init_default_templates(db)
        from app.models.user import User
        if not db.query(User).filter(User.email == "admin@camis.in").first():
            from seed import seed
            seed()
            print("Seeded demo practice and sample accounts successfully.")
except Exception as e:
    print(f"Startup initialization note: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
)

# Static Uploads directory mount
upload_dir = Path("backend/uploads")
upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_dir)), name="uploads")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(users_router, prefix=settings.API_V1_STR)
app.include_router(clients_router, prefix=settings.API_V1_STR)
app.include_router(tasks_router, prefix=settings.API_V1_STR)
app.include_router(firms_router, prefix=settings.API_V1_STR)
app.include_router(analytics_router, prefix=settings.API_V1_STR)
app.include_router(dev_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "docs": f"{settings.API_V1_STR}/docs",
    }

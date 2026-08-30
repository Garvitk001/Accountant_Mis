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
from app.core.logging_config import setup_dev_logging
from app.services.recurring_engine import init_default_templates
from app.core.database import SessionLocal

# Initialize developer telemetry and logging buffer
setup_dev_logging()

# Create DB tables
Base.metadata.create_all(bind=engine)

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
app.include_router(analytics_router, prefix=settings.API_V1_STR)
app.include_router(dev_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "docs": f"{settings.API_V1_STR}/docs",
    }

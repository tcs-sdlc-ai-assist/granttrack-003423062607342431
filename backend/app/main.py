from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.exceptions.handlers import register_exception_handlers

# Import ALL routers
from app.routers import (
    auth,
    grant_cycles,
    applications,
    reviewers,
    scoring,
    awards,
    compliance,
    notifications,
    exports,
    health,
)

app = FastAPI(
    title="GrantTrack API",
    description="Grant Management System API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers
register_exception_handlers(app)

# Include all routers
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(grant_cycles.router)
app.include_router(applications.router)
app.include_router(reviewers.router)
app.include_router(scoring.router)
app.include_router(awards.router)
app.include_router(compliance.router)
app.include_router(notifications.router)
app.include_router(exports.router)

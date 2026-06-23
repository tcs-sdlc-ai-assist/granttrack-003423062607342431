import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.application import Application
from app.models.user import User
from app.schemas.application import (
    ApplicationDraftCreate,
    ApplicationDraftResponse,
    ApplicationResponse,
    ApplicationSubmitRequest,
)
from app.schemas.common import PaginatedResponse
from app.services import application_service

router = APIRouter(prefix="/api/v1/applications", tags=["applications"])


@router.post(
    "/draft",
    response_model=ApplicationDraftResponse,
    status_code=status.HTTP_201_CREATED,
)
async def save_draft(
    draft_data: ApplicationDraftCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["applicant"]))],
) -> ApplicationDraftResponse:
    """Save or update a draft application for the current user."""
    application = await application_service.save_draft(db, current_user.id, draft_data)
    return ApplicationDraftResponse.model_validate(application)


@router.get("/draft/{cycle_id}", response_model=ApplicationDraftResponse)
async def get_draft(
    cycle_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["applicant"]))],
) -> ApplicationDraftResponse:
    """Retrieve the current user's draft application for a given cycle."""
    application = await application_service.get_draft(db, current_user.id, cycle_id)
    return ApplicationDraftResponse.model_validate(application)


@router.post("/submit", response_model=ApplicationResponse)
async def submit_application(
    submit_data: ApplicationSubmitRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["applicant"]))],
) -> ApplicationResponse:
    """Submit a draft application after eligibility and completeness checks."""
    application = await application_service.submit_application(db, submit_data.application_id)
    return ApplicationResponse.model_validate(application)


@router.get("/{application_id}", response_model=ApplicationResponse)
async def get_application(
    application_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ApplicationResponse:
    """Retrieve a single application by ID."""
    application = await application_service.get_application(db, application_id)
    return ApplicationResponse.model_validate(application)


@router.get("/", response_model=PaginatedResponse[ApplicationResponse])
async def list_applications(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    cycle_id: uuid.UUID | None = Query(None, description="Filter by grant cycle ID"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
) -> PaginatedResponse[ApplicationResponse]:
    """Return a paginated list of applications, optionally filtered by cycle."""
    if cycle_id is not None:
        items, total = await application_service.list_applications_for_cycle(
            db, cycle_id, page, page_size
        )
    else:
        offset = (page - 1) * page_size

        count_result = await db.execute(
            select(func.count()).select_from(Application)
        )
        total = count_result.scalar_one()

        items_result = await db.execute(
            select(Application).offset(offset).limit(page_size)
        )
        items = list(items_result.scalars().all())

    return PaginatedResponse[ApplicationResponse](
        items=[ApplicationResponse.model_validate(a) for a in items],
        total=total,
        page=page,
        page_size=page_size,
    )

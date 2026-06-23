import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User
from app.schemas.application import ApplicationResponse
from app.schemas.reviewer import (
    ConflictDisclosureRequest,
    ConflictDisclosureResponse,
    ReviewerAssignmentResponse,
    ReviewerAssignRequest,
)
from app.services import reviewer_assignment_service, reviewer_conflict_service

router = APIRouter(prefix="/api/v1/reviewers", tags=["reviewers"])


@router.post(
    "/assign",
    response_model=list[ReviewerAssignmentResponse],
    status_code=status.HTTP_201_CREATED,
)
async def assign_reviewers(
    request: ReviewerAssignRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["program_manager"]))],
) -> list[ReviewerAssignmentResponse]:
    """Assign reviewers to applications for a grant cycle."""
    assignments = await reviewer_assignment_service.assign_reviewers(
        db, request, current_user.id
    )
    return [ReviewerAssignmentResponse.model_validate(a) for a in assignments]


@router.post(
    "/conflicts",
    response_model=ConflictDisclosureResponse,
    status_code=status.HTTP_201_CREATED,
)
async def disclose_conflict(
    request: ConflictDisclosureRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["reviewer"]))],
) -> ConflictDisclosureResponse:
    """Disclose a conflict of interest for the current reviewer."""
    conflict = await reviewer_conflict_service.disclose_conflict(
        db, current_user.id, request
    )
    return ConflictDisclosureResponse.model_validate(conflict)


@router.get(
    "/accessible-applications",
    response_model=list[ApplicationResponse],
)
async def get_accessible_applications(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["reviewer"]))],
) -> list[ApplicationResponse]:
    """Return applications accessible to the current reviewer."""
    applications = await reviewer_assignment_service.get_accessible_applications(
        db, current_user.id
    )
    return [ApplicationResponse.model_validate(app) for app in applications]

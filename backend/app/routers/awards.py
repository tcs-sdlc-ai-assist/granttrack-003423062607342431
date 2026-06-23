import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User
from app.schemas.award import AwardDecisionRequest, AwardDecisionResponse
from app.services import award_decision_service

router = APIRouter(prefix="/api/v1/awards", tags=["awards"])


@router.post(
    "/decisions",
    response_model=AwardDecisionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def record_decision(
    request: AwardDecisionRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["program_manager"]))],
) -> AwardDecisionResponse:
    """Record an award decision for an application."""
    decision = await award_decision_service.record_decision(
        db, current_user.id, request
    )
    return AwardDecisionResponse.model_validate(decision)


@router.get(
    "/decisions/{application_id}",
    response_model=list[AwardDecisionResponse],
)
async def get_decision_history(
    application_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[AwardDecisionResponse]:
    """Retrieve all award decisions for an application."""
    decisions = await award_decision_service.get_decision_history(db, application_id)
    return [AwardDecisionResponse.model_validate(d) for d in decisions]

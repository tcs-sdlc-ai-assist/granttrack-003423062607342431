import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User
from app.schemas.scoring import ScoreSubmitRequest, ScoreSubmitResponse, ScoreTotalsResponse
from app.services import scoring_service

router = APIRouter(prefix="/api/v1/scoring", tags=["scoring"])


@router.post(
    "/submit",
    response_model=ScoreSubmitResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_score(
    request: ScoreSubmitRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["reviewer"]))],
) -> ScoreSubmitResponse:
    """Submit a score for an application."""
    score = await scoring_service.submit_score(db, current_user.id, request)
    return ScoreSubmitResponse.model_validate(score)


@router.get(
    "/totals/{application_id}",
    response_model=ScoreTotalsResponse,
)
async def get_score_totals(
    application_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ScoreTotalsResponse:
    """Calculate and return aggregate scoring totals for an application."""
    return await scoring_service.calculate_totals(db, application_id)

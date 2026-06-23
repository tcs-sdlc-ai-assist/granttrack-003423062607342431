import uuid
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.models.reviewer_assignment import ReviewerAssignment
from app.models.reviewer_conflict import ReviewerConflict
from app.models.score_history import ScoreHistory
from app.schemas.scoring import ScoreSubmitRequest, ScoreSubmitResponse, ScoreTotalsResponse


async def submit_score(
    db: AsyncSession,
    reviewer_id: uuid.UUID,
    request: ScoreSubmitRequest,
) -> ScoreHistory:
    """Submit a score for an application (immutable, append-only)."""

    # Validate reviewer is assigned to the application
    assignment_result = await db.execute(
        select(ReviewerAssignment).where(
            ReviewerAssignment.application_id == request.application_id,
            ReviewerAssignment.reviewer_id == reviewer_id,
        )
    )
    assignment = assignment_result.scalar_one_or_none()
    if assignment is None:
        raise AuthorizationError(
            "Reviewer is not assigned to this application"
        )

    # Check no active conflict of interest
    conflict_result = await db.execute(
        select(ReviewerConflict).where(
            ReviewerConflict.reviewer_id == reviewer_id,
            ReviewerConflict.application_id == request.application_id,
            ReviewerConflict.status == "active",
        )
    )
    conflict = conflict_result.scalar_one_or_none()
    if conflict is not None:
        raise ConflictError(
            "Reviewer has an active conflict of interest for this application"
        )

    # Calculate total as sum of all score values
    total = Decimal(str(sum(request.scores.values())))

    score_record = ScoreHistory(
        application_id=request.application_id,
        reviewer_id=reviewer_id,
        scores=request.scores,
        total=total,
        comments=request.comments,
    )
    db.add(score_record)
    await db.flush()
    await db.refresh(score_record)
    return score_record


async def calculate_totals(
    db: AsyncSession,
    application_id: uuid.UUID,
) -> ScoreTotalsResponse:
    """Calculate aggregate scoring totals for an application."""

    result = await db.execute(
        select(ScoreHistory).where(
            ScoreHistory.application_id == application_id,
        )
    )
    scores = list(result.scalars().all())

    if not scores:
        raise NotFoundError("No scores found for this application")

    totals = [float(s.total) for s in scores]
    reviewer_ids = {s.reviewer_id for s in scores}
    reviewer_count = len(reviewer_ids)

    avg_total = sum(totals) / len(totals)

    # Statistical variance (population variance)
    if len(totals) > 1:
        variance = sum((t - avg_total) ** 2 for t in totals) / len(totals)
    else:
        variance = 0.0

    score_responses = [
        ScoreSubmitResponse.model_validate(s) for s in scores
    ]

    return ScoreTotalsResponse(
        application_id=application_id,
        total=round(avg_total, 2),
        variance=round(variance, 2),
        reviewer_count=reviewer_count,
        scores=score_responses,
    )

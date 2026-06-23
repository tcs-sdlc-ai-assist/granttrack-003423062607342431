import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.award_decision import AwardDecisionHistory
from app.schemas.award import AwardDecisionRequest


async def record_decision(
    db: AsyncSession,
    decided_by: uuid.UUID,
    request: AwardDecisionRequest,
) -> AwardDecisionHistory:
    """Record an award decision (immutable, append-only)."""

    decision_record = AwardDecisionHistory(
        application_id=request.application_id,
        decision=request.decision,
        amount=request.amount,
        decided_by=decided_by,
    )
    db.add(decision_record)
    await db.flush()
    await db.refresh(decision_record)
    return decision_record


async def get_decision_history(
    db: AsyncSession,
    application_id: uuid.UUID,
) -> list[AwardDecisionHistory]:
    """Retrieve all award decisions for an application, newest first."""

    result = await db.execute(
        select(AwardDecisionHistory)
        .where(AwardDecisionHistory.application_id == application_id)
        .order_by(AwardDecisionHistory.decided_at.desc())
    )
    return list(result.scalars().all())

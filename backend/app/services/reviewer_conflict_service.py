import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import DuplicateError, NotFoundError
from app.models.reviewer_conflict import ReviewerConflict
from app.schemas.reviewer import ConflictDisclosureRequest


async def disclose_conflict(
    db: AsyncSession,
    reviewer_id: uuid.UUID,
    request: ConflictDisclosureRequest,
) -> ReviewerConflict:
    """Disclose a new conflict of interest for a reviewer on an application."""
    result = await db.execute(
        select(ReviewerConflict).where(
            ReviewerConflict.reviewer_id == reviewer_id,
            ReviewerConflict.application_id == request.application_id,
            ReviewerConflict.status == "active",
        )
    )
    existing = result.scalar_one_or_none()
    if existing is not None:
        raise DuplicateError(
            "An active conflict already exists for this reviewer and application"
        )

    conflict = ReviewerConflict(
        reviewer_id=reviewer_id,
        application_id=request.application_id,
        conflict_type=request.conflict_type,
        details=request.details,
        status="active",
    )
    db.add(conflict)
    await db.flush()
    await db.refresh(conflict)
    return conflict


async def has_conflict(
    db: AsyncSession,
    reviewer_id: uuid.UUID,
    application_id: uuid.UUID,
) -> bool:
    """Check whether an active conflict exists for a reviewer on an application."""
    result = await db.execute(
        select(ReviewerConflict.id).where(
            ReviewerConflict.reviewer_id == reviewer_id,
            ReviewerConflict.application_id == application_id,
            ReviewerConflict.status == "active",
        )
    )
    return result.scalar_one_or_none() is not None


async def resolve_conflict(
    db: AsyncSession,
    conflict_id: uuid.UUID,
) -> ReviewerConflict:
    """Resolve an existing conflict by setting its status to 'resolved'."""
    result = await db.execute(
        select(ReviewerConflict).where(ReviewerConflict.id == conflict_id)
    )
    conflict = result.scalar_one_or_none()
    if conflict is None:
        raise NotFoundError("Conflict not found")

    conflict.status = "resolved"
    await db.flush()
    await db.refresh(conflict)
    return conflict

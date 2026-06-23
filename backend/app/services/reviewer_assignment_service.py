import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.application import Application
from app.models.reviewer_assignment import ReviewerAssignment
from app.models.reviewer_conflict import ReviewerConflict
from app.schemas.reviewer import ReviewerAssignRequest


async def assign_reviewers(
    db: AsyncSession,
    request: ReviewerAssignRequest,
    assigned_by: uuid.UUID,
) -> list[ReviewerAssignment]:
    """Assign reviewers to applications, skipping pairs with active conflicts."""
    assignments: list[ReviewerAssignment] = []

    for application_id in request.application_ids:
        for reviewer_id in request.reviewer_ids:
            # Check for an active conflict
            conflict_result = await db.execute(
                select(ReviewerConflict.id).where(
                    ReviewerConflict.reviewer_id == reviewer_id,
                    ReviewerConflict.application_id == application_id,
                    ReviewerConflict.status == "active",
                )
            )
            if conflict_result.scalar_one_or_none() is not None:
                continue

            assignment = ReviewerAssignment(
                cycle_id=request.cycle_id,
                application_id=application_id,
                reviewer_id=reviewer_id,
                assignment_mode=request.assignment_mode,
                assigned_by=assigned_by,
            )
            db.add(assignment)
            assignments.append(assignment)

    await db.flush()
    for assignment in assignments:
        await db.refresh(assignment)

    return assignments


async def get_accessible_applications(
    db: AsyncSession,
    reviewer_id: uuid.UUID,
) -> list[Application]:
    """Return applications assigned to a reviewer that have no active conflict."""
    # Fetch all assignments for this reviewer
    assignment_result = await db.execute(
        select(ReviewerAssignment).where(
            ReviewerAssignment.reviewer_id == reviewer_id,
        )
    )
    assignments = assignment_result.scalars().all()

    accessible: list[Application] = []
    for assignment in assignments:
        # Check for active conflict on this application
        conflict_result = await db.execute(
            select(ReviewerConflict.id).where(
                ReviewerConflict.reviewer_id == reviewer_id,
                ReviewerConflict.application_id == assignment.application_id,
                ReviewerConflict.status == "active",
            )
        )
        if conflict_result.scalar_one_or_none() is not None:
            continue

        accessible.append(assignment.application)

    return accessible

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import NotFoundError, ValidationError
from app.models.deliverable import Deliverable
from app.schemas.compliance import ComplianceStatusResponse, DeliverableSubmitRequest


async def submit_deliverable(
    db: AsyncSession,
    grantee_id: uuid.UUID,
    request: DeliverableSubmitRequest,
) -> Deliverable:
    """Create a new deliverable submission for a grantee."""
    deliverable = Deliverable(
        grantee_id=grantee_id,
        deliverable_type=request.deliverable_type,
        description=request.description,
        attachment_url=request.attachment_url,
        submitted_by=grantee_id,
        status="pending",
    )
    db.add(deliverable)
    await db.flush()
    await db.refresh(deliverable)
    return deliverable


async def approve_deliverable(
    db: AsyncSession,
    deliverable_id: uuid.UUID,
    status: str,
) -> Deliverable:
    """Approve or reject a deliverable by updating its status."""
    result = await db.execute(
        select(Deliverable).where(Deliverable.id == deliverable_id)
    )
    deliverable = result.scalar_one_or_none()
    if deliverable is None:
        raise NotFoundError("Deliverable not found")

    if status not in ("approved", "rejected"):
        raise ValidationError("Status must be 'approved' or 'rejected'")

    deliverable.status = status
    await db.flush()
    await db.refresh(deliverable)
    return deliverable


async def get_compliance_status(
    db: AsyncSession,
    grantee_id: uuid.UUID,
) -> ComplianceStatusResponse:
    """Calculate compliance status for a grantee based on their deliverables."""
    result = await db.execute(
        select(Deliverable).where(Deliverable.grantee_id == grantee_id)
    )
    deliverables = result.scalars().all()

    total = len(deliverables)
    approved = sum(1 for d in deliverables if d.status == "approved")
    pending = sum(1 for d in deliverables if d.status == "pending")
    rejected = sum(1 for d in deliverables if d.status == "rejected")
    is_compliant = pending == 0 and rejected == 0 and total > 0

    return ComplianceStatusResponse(
        grantee_id=grantee_id,
        total_deliverables=total,
        approved=approved,
        pending=pending,
        rejected=rejected,
        is_compliant=is_compliant,
    )

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User
from app.schemas.compliance import (
    ComplianceStatusResponse,
    DeliverableApprovalRequest,
    DeliverableResponse,
    DeliverableSubmitRequest,
)
from app.services import compliance_service

router = APIRouter(prefix="/api/v1/compliance", tags=["compliance"])


@router.post(
    "/deliverables",
    response_model=DeliverableResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_deliverable(
    deliverable_data: DeliverableSubmitRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["applicant"]))],
) -> DeliverableResponse:
    """Submit a new deliverable for compliance tracking."""
    deliverable = await compliance_service.submit_deliverable(
        db, current_user.id, deliverable_data
    )
    return DeliverableResponse.model_validate(deliverable)


@router.put(
    "/deliverables/{deliverable_id}/approve",
    response_model=DeliverableResponse,
)
async def approve_deliverable(
    deliverable_id: uuid.UUID,
    approval_data: DeliverableApprovalRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[
        User, Depends(require_role(["compliance_officer", "program_manager"]))
    ],
) -> DeliverableResponse:
    """Approve or reject a deliverable."""
    deliverable = await compliance_service.approve_deliverable(
        db, deliverable_id, approval_data.status
    )
    return DeliverableResponse.model_validate(deliverable)


@router.get(
    "/status/{grantee_id}",
    response_model=ComplianceStatusResponse,
)
async def get_compliance_status(
    grantee_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ComplianceStatusResponse:
    """Retrieve compliance status for a grantee."""
    return await compliance_service.get_compliance_status(db, grantee_id)

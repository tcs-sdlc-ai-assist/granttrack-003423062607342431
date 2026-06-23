import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User
from app.schemas.export import ExportGenerateRequest, ExportResponse
from app.services import data_export_service

router = APIRouter(prefix="/api/v1/exports", tags=["exports"])


@router.post(
    "/",
    response_model=ExportResponse,
    status_code=status.HTTP_201_CREATED,
)
async def generate_export(
    export_data: ExportGenerateRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[
        User, Depends(require_role(["program_manager", "compliance_officer"]))
    ],
) -> ExportResponse:
    """Generate a new data export."""
    export = await data_export_service.generate_export(
        db, current_user.id, export_data
    )
    return ExportResponse.model_validate(export)


@router.get(
    "/{export_id}",
    response_model=ExportResponse,
)
async def get_export_status(
    export_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ExportResponse:
    """Retrieve the status of a data export."""
    export = await data_export_service.get_export_status(db, export_id)
    return ExportResponse.model_validate(export)

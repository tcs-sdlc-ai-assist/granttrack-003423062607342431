import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import NotFoundError
from app.models.data_export import DataExport
from app.schemas.export import ExportGenerateRequest


async def generate_export(
    db: AsyncSession,
    user_id: uuid.UUID,
    request: ExportGenerateRequest,
) -> DataExport:
    """Create a data export request and simulate processing to completion."""
    export = DataExport(
        cycle_id=request.cycle_id,
        export_type=request.export_type,
        requested_by=user_id,
        status="queued",
    )
    db.add(export)
    await db.flush()
    await db.refresh(export)

    # Simulate processing: mark as completed immediately
    export.status = "completed"
    export.generated_at = datetime.now(timezone.utc)
    export.download_url = f"/api/v1/exports/{export.id}/download"
    await db.flush()
    await db.refresh(export)
    return export


async def get_export_status(
    db: AsyncSession,
    export_id: uuid.UUID,
) -> DataExport:
    """Retrieve a data export by its ID."""
    result = await db.execute(
        select(DataExport).where(DataExport.id == export_id)
    )
    export = result.scalar_one_or_none()
    if export is None:
        raise NotFoundError("Data export not found")
    return export

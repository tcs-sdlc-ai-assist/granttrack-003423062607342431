import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ExportGenerateRequest(BaseModel):
    cycle_id: uuid.UUID
    export_type: str  # "audit" or "board_packet"


class ExportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    cycle_id: uuid.UUID
    export_type: str
    requested_by: uuid.UUID
    status: str
    generated_at: datetime | None = None
    download_url: str | None = None
    created_at: datetime

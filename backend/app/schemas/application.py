import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ApplicationDraftCreate(BaseModel):
    cycle_id: uuid.UUID
    application_data: dict[str, Any]
    attachments: dict[str, Any] | None = None


class ApplicationDraftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    applicant_id: uuid.UUID
    cycle_id: uuid.UUID
    application_data: dict[str, Any]
    attachments: dict[str, Any] | None = None
    status: str
    version: int
    created_at: datetime
    updated_at: datetime | None = None


class ApplicationSubmitRequest(BaseModel):
    application_id: uuid.UUID


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    applicant_id: uuid.UUID
    cycle_id: uuid.UUID
    application_data: dict[str, Any]
    attachments: dict[str, Any] | None = None
    status: str
    version: int
    submitted_at: datetime | None = None
    confirmation_receipt: str | None = None
    created_at: datetime
    updated_at: datetime | None = None


class ApplicationVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    version: int
    application_data: dict[str, Any]
    attachments: dict[str, Any] | None = None
    submitted_at: datetime | None = None
    created_at: datetime

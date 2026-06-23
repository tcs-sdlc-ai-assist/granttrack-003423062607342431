import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ReviewerAssignRequest(BaseModel):
    cycle_id: uuid.UUID
    application_ids: list[uuid.UUID]
    reviewer_ids: list[uuid.UUID]
    assignment_mode: str = "manual"


class ReviewerAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    cycle_id: uuid.UUID
    application_id: uuid.UUID
    reviewer_id: uuid.UUID
    assignment_mode: str
    assigned_at: datetime
    assigned_by: uuid.UUID


class ConflictDisclosureRequest(BaseModel):
    application_id: uuid.UUID
    conflict_type: str
    details: str


class ConflictDisclosureResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    reviewer_id: uuid.UUID
    application_id: uuid.UUID
    conflict_type: str
    details: str
    disclosed_at: datetime
    status: str


class AccessibleApplicationResponse(BaseModel):
    application_id: uuid.UUID
    cycle_id: uuid.UUID
    applicant_id: uuid.UUID
    status: str

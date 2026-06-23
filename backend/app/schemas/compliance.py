import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DeliverableSubmitRequest(BaseModel):
    deliverable_type: str
    description: str
    attachment_url: str


class DeliverableResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    grantee_id: uuid.UUID
    deliverable_type: str
    description: str
    attachment_url: str
    submitted_by: uuid.UUID
    submitted_at: datetime
    status: str


class DeliverableApprovalRequest(BaseModel):
    status: str  # "approved" or "rejected"


class ComplianceStatusResponse(BaseModel):
    grantee_id: uuid.UUID
    total_deliverables: int
    approved: int
    pending: int
    rejected: int
    is_compliant: bool

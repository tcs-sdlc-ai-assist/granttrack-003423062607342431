import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AwardDecisionRequest(BaseModel):
    application_id: uuid.UUID
    decision: str
    amount: float | None = None


class AwardDecisionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    decision: str
    amount: float | None = None
    decided_by: uuid.UUID
    decided_at: datetime


class AwardHistoryResponse(BaseModel):
    application_id: uuid.UUID
    decisions: list[AwardDecisionResponse]

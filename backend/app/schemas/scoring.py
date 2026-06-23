import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ScoreSubmitRequest(BaseModel):
    application_id: uuid.UUID
    scores: dict[str, float]
    comments: str | None = None


class ScoreSubmitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    application_id: uuid.UUID
    reviewer_id: uuid.UUID
    scores: dict[str, float]
    total: float
    comments: str | None = None
    submitted_at: datetime


class ScoreTotalsResponse(BaseModel):
    application_id: uuid.UUID
    total: float
    variance: float
    reviewer_count: int
    scores: list[ScoreSubmitResponse]

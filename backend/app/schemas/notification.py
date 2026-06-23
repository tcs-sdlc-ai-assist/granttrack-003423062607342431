import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationSendRequest(BaseModel):
    user_id: uuid.UUID
    event_type: str
    message: str
    related_entity_id: uuid.UUID | None = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    event_type: str
    message: str
    related_entity_id: uuid.UUID | None = None
    is_read: bool
    created_at: datetime

import uuid
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class GrantCycleCreate(BaseModel):
    name: str
    start_date: date
    end_date: date
    eligibility_criteria: dict[str, Any] = {}
    form_schema: dict[str, Any] = {}
    scoring_rubric: dict[str, Any] = {}
    budget_template: dict[str, Any] = {}
    attachment_rules: dict[str, Any] = {}


class GrantCycleUpdate(BaseModel):
    name: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    eligibility_criteria: dict[str, Any] | None = None
    form_schema: dict[str, Any] | None = None
    scoring_rubric: dict[str, Any] | None = None
    budget_template: dict[str, Any] | None = None
    attachment_rules: dict[str, Any] | None = None


class GrantCycleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    start_date: date
    end_date: date
    eligibility_criteria: dict[str, Any]
    form_schema: dict[str, Any]
    scoring_rubric: dict[str, Any]
    budget_template: dict[str, Any]
    attachment_rules: dict[str, Any]
    created_by: uuid.UUID
    created_at: datetime
    updated_at: datetime | None = None

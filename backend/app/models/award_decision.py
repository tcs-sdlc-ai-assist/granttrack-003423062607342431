import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, Numeric, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, GUID, generate_uuid

if TYPE_CHECKING:
    from app.models.application import Application
    from app.models.user import User


class AwardDecisionHistory(Base):
    """Immutable award decision record — rows are never updated."""

    __tablename__ = "award_decision_histories"

    id: Mapped[uuid.UUID] = mapped_column(
        GUID,
        primary_key=True,
        default=generate_uuid,
        server_default=text("gen_random_uuid()"),
    )
    application_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("applications.id"), nullable=False
    )
    decision: Mapped[str] = mapped_column(
        String(16), nullable=False
    )  # awarded / rejected / pending
    amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2), nullable=True
    )
    decided_by: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("users.id"), nullable=False
    )
    decided_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    application: Mapped["Application"] = relationship("Application", lazy="selectin")
    decider: Mapped["User"] = relationship("User", lazy="selectin")

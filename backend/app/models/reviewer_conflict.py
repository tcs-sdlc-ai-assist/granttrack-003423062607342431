import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, GUID, generate_uuid

if TYPE_CHECKING:
    from app.models.application import Application
    from app.models.user import User


class ReviewerConflict(Base):
    __tablename__ = "reviewer_conflicts"

    id: Mapped[uuid.UUID] = mapped_column(
        GUID,
        primary_key=True,
        default=generate_uuid,
        server_default=text("gen_random_uuid()"),
    )
    reviewer_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("users.id"), nullable=False
    )
    application_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("applications.id"), nullable=False
    )
    conflict_type: Mapped[str] = mapped_column(String(32), nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    disclosed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="active",
        server_default=text("'active'"),
    )  # active / resolved

    # Relationships
    reviewer: Mapped["User"] = relationship("User", lazy="selectin")
    application: Mapped["Application"] = relationship("Application", lazy="selectin")

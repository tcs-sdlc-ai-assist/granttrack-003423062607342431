import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, GUID, generate_uuid

if TYPE_CHECKING:
    from app.models.application import Application
    from app.models.grant_cycle import GrantCycle
    from app.models.user import User


class ReviewerAssignment(Base):
    __tablename__ = "reviewer_assignments"

    id: Mapped[uuid.UUID] = mapped_column(
        GUID,
        primary_key=True,
        default=generate_uuid,
        server_default=text("gen_random_uuid()"),
    )
    cycle_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("grant_cycles.id"), nullable=False
    )
    application_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("applications.id"), nullable=False
    )
    reviewer_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("users.id"), nullable=False
    )
    assignment_mode: Mapped[str] = mapped_column(
        String(16), nullable=False
    )  # manual / rule_based
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    assigned_by: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("users.id"), nullable=False
    )

    # Relationships
    cycle: Mapped["GrantCycle"] = relationship(
        "GrantCycle", lazy="selectin"
    )
    application: Mapped["Application"] = relationship(
        "Application", lazy="selectin"
    )
    reviewer: Mapped["User"] = relationship(
        "User",
        foreign_keys=[reviewer_id],
        lazy="selectin",
    )
    assigner: Mapped["User"] = relationship(
        "User",
        foreign_keys=[assigned_by],
        lazy="selectin",
    )

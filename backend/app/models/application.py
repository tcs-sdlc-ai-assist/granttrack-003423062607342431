import uuid
from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, GUID, generate_uuid

if TYPE_CHECKING:
    from app.models.application_version import ApplicationVersion
    from app.models.grant_cycle import GrantCycle
    from app.models.user import User


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (
        UniqueConstraint(
            "applicant_id", "cycle_id", "version", name="uq_applicant_cycle_version"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        GUID,
        primary_key=True,
        default=generate_uuid,
        server_default=text("gen_random_uuid()"),
    )
    applicant_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("users.id"), nullable=False
    )
    cycle_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("grant_cycles.id"), nullable=False
    )
    application_data: Mapped[dict] = mapped_column(
        JSONB, nullable=False, server_default=text("'{}'::jsonb")
    )
    attachments: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="draft", server_default=text("'draft'")
    )
    version: Mapped[int] = mapped_column(
        Integer, nullable=False, default=1, server_default=text("1")
    )
    submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    confirmation_receipt: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    # Relationships
    applicant: Mapped["User"] = relationship("User", lazy="selectin")
    cycle: Mapped["GrantCycle"] = relationship(
        "GrantCycle", back_populates="applications", lazy="selectin"
    )
    versions: Mapped[List["ApplicationVersion"]] = relationship(
        "ApplicationVersion", back_populates="application", lazy="selectin"
    )

import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    func,
    Column
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class FreelanceProject(Base):
    __tablename__ = "freelance_projects"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    owner_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    client_name: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
        default="Verified Client",
    )

    logo_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    skills: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)

    # Hourly | Fixed Price
    pricing_type: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default="Fixed Price",
        index=True,
    )

    # Remote | Part Time | On-site
    work_mode: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default="Remote",
        index=True,
    )

    rate_label: Mapped[str] = mapped_column(String(80), nullable=False)
    budget_label: Mapped[str] = mapped_column(String(80), nullable=False)

    budget_min: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    budget_max: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        index=True,
    )

    est_time_label: Mapped[str] = mapped_column(
        String(80),
        nullable=False,
        default="Est. 7 - 14 days",
    )

    is_featured: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        index=True,
    )

    # open | in_progress | completed | closed
    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="open",
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    proposals: Mapped[list["FreelanceProposal"]] = relationship(
        "FreelanceProposal",
        back_populates="project",
        cascade="all, delete-orphan",
    )


class FreelanceProposal(Base):
    __tablename__ = "freelance_proposals"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("freelance_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    freelancer_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    bid_amount: Mapped[str] = mapped_column(String(80), nullable=False)
    delivery_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    proposal_note: Mapped[str | None] = mapped_column(Text, nullable=True)

    # submitted | shortlisted | accepted | rejected
    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="submitted",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    project: Mapped["FreelanceProject"] = relationship(
        "FreelanceProject",
        back_populates="proposals",
    )

    deliverable_url = Column(Text, nullable=True)
    deliverable_note = Column(Text, nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=True)

    upi_id = Column(String(120), nullable=True)
    payout_utr = Column(String(120), nullable=True)


class SavedFreelanceProject(Base):
    __tablename__ = "saved_freelance_projects"
    __table_args__ = (
        UniqueConstraint("user_id", "project_id", name="uq_saved_user_project"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("freelance_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
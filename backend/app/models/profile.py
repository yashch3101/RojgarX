import uuid

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.db.database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    full_name = Column(String(255), nullable=True)

    email = Column(String(255), nullable=True)

    phone = Column(String(50), nullable=True)

    headline = Column(String(500), nullable=True)

    summary = Column(Text, nullable=True)

    location = Column(String(255), nullable=True)

    profile_photo_url = Column(String(1000), nullable=True)

    github_url = Column(String(1000), nullable=True)

    linkedin_url = Column(String(1000), nullable=True)

    portfolio_url = Column(String(1000), nullable=True)

    onboarding_completed = Column(
        Boolean,
        default=False,
        nullable=False,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
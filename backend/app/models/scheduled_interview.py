import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from app.db.database import Base


class ScheduledInterview(Base):
    __tablename__ = "scheduled_interviews"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    hr_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    company_name = Column(String(160), nullable=False)
    company_logo = Column(String(500), nullable=True)
    role_title = Column(String(160), nullable=False)
    location = Column(String(160), default="Remote / India", nullable=False)

    # Tabs: "Invites" | "Upcoming" | "Completed" | "Cancelled"
    tab_status = Column(String(32), default="Invites", nullable=False, index=True)
    # Badge: "Invite" | "Confirmed" | "Scheduled" | "Completed" | "Cancelled"
    badge_status = Column(String(32), default="Invite", nullable=False)

    scheduled_date = Column(String(64), nullable=False)   # e.g. "20 May 2026"
    scheduled_time = Column(String(64), nullable=False)   # e.g. "10:00 AM IST"
    round_type = Column(String(64), default="Technical", nullable=False)
    duration_mins = Column(Integer, default=45, nullable=False)

    interviewer_name = Column(String(120), nullable=False)
    interviewer_role = Column(String(120), default="Hiring Lead", nullable=False)
    interviewer_pic = Column(String(500), nullable=True)

    meeting_url = Column(String(500), nullable=False)
    notes = Column(Text, nullable=True)
    score_out_of_five = Column(Float, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
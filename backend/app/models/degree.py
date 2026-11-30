import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Integer, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.dialects.postgresql import UUID
from app.db.database import Base


class DegreeProgram(Base):
    __tablename__ = "degree_programs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    title = Column(String(160), nullable=False)
    category = Column(String(50), nullable=False, index=True)  # B.Tech, MBA, BCA, BBA, MCA, M.Tech, Diploma
    university = Column(String(180), nullable=False, index=True)
    logo_url = Column(Text, nullable=True)

    duration = Column(String(60), nullable=False)       # e.g. "3 Years"
    level = Column(String(60), nullable=False)          # e.g. "UG Degree", "PG Degree"
    is_ugc_entitled = Column(Boolean, default=True, nullable=False)

    price_label = Column(String(60), nullable=False)    # e.g. "₹25,000"
    price_per = Column(String(40), nullable=False)      # e.g. "/ Sem" or "/ Year"
    total_fees_label = Column(String(80), nullable=False)  # e.g. "Total Fees: ₹2,00,000"
    installment_amount = Column(Integer, default=0, nullable=False)  # for numeric filtering/comparison
    emi_option = Column(String(200), nullable=True)

    short_desc = Column(Text, nullable=False)
    overview = Column(Text, nullable=False)
    eligibility = Column(Text, nullable=False)
    specializations = Column(JSON, default=list, nullable=False)
    highlights = Column(JSON, default=list, nullable=False)
    tags = Column(JSON, default=list, nullable=False)

    is_popular = Column(Boolean, default=True, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class DegreeEnrollment(Base):
    __tablename__ = "degree_enrollments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    degree_id = Column(UUID(as_uuid=True), ForeignKey("degree_programs.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    status = Column(String(40), default="interested", nullable=False)  # interested, applied, enrolled
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
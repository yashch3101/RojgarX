import uuid
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    Float,
    String,
    Text,
    Boolean,
    JSON,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


# ============================================================
# INTERVIEW SESSION
# ============================================================

class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "profiles.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    # --------------------------------------------------------
    # Interview state
    # --------------------------------------------------------

    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="created",
        index=True,
    )

    current_category: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    current_question_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    total_questions: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    # --------------------------------------------------------
    # Adaptive interview state
    # --------------------------------------------------------

    technical_question_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    communication_question_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    behavioral_question_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    problem_solving_question_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    strong_answer_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    weak_answer_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    # --------------------------------------------------------
    # Scores
    # --------------------------------------------------------

    technical_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    communication_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    behavioral_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    problem_solving_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    integrity_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    overall_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    # --------------------------------------------------------
    # Integrity / anti-cheating
    # --------------------------------------------------------

    warning_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    cheating_penalty: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.0,
    )

    # --------------------------------------------------------
    # Reproducibility
    #
    # Candidate profile is copied at interview start.
    # This means if profile changes later, old interviews
    # still have the exact context used by the AI.
    # --------------------------------------------------------

    candidate_context: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    # --------------------------------------------------------
    # Realtime session information
    # --------------------------------------------------------

    room_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        unique=True,
    )

    # --------------------------------------------------------
    # Timestamps
    # --------------------------------------------------------

    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # --------------------------------------------------------
    # Relationships
    # --------------------------------------------------------

    questions: Mapped[list["InterviewQuestion"]] = relationship(
        "InterviewQuestion",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="InterviewQuestion.question_number",
    )

    integrity_events: Mapped[list["IntegrityEvent"]] = relationship(
        "IntegrityEvent",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="IntegrityEvent.created_at",
    )


# ============================================================
# INTERVIEW QUESTION
# ============================================================

class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "interview_sessions.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    # --------------------------------------------------------
    # Question identity
    # --------------------------------------------------------

    question_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
    )

    difficulty: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="medium",
    )

    question_text: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # --------------------------------------------------------
    # Question grounding
    # --------------------------------------------------------

    skill: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    project: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    expected_concepts: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    # --------------------------------------------------------
    # AI metadata
    # --------------------------------------------------------

    generation_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    is_follow_up: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    # --------------------------------------------------------
    # Timing
    # --------------------------------------------------------

    asked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    answered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # --------------------------------------------------------
    # Relationship
    # --------------------------------------------------------

    session: Mapped["InterviewSession"] = relationship(
        "InterviewSession",
        back_populates="questions",
    )

    answer: Mapped["InterviewAnswer | None"] = relationship(
        "InterviewAnswer",
        back_populates="question",
        uselist=False,
        cascade="all, delete-orphan",
    )


# ============================================================
# INTERVIEW ANSWER
# ============================================================

class InterviewAnswer(Base):
    __tablename__ = "interview_answers"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "interview_questions.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        unique=True,
        index=True,
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "interview_sessions.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    # --------------------------------------------------------
    # Candidate response
    # --------------------------------------------------------

    transcript: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    response_duration_seconds: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    # --------------------------------------------------------
    # AI evaluation
    # --------------------------------------------------------

    score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    correctness_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    conceptual_clarity_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    depth_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    relevance_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    communication_score: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    is_correct: Mapped[bool | None] = mapped_column(
        Boolean,
        nullable=True,
    )

    evaluation: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    strengths: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    weaknesses: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    missing_concepts: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True,
    )

    # --------------------------------------------------------
    # Integrity snapshot
    # --------------------------------------------------------

    integrity_penalty: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.0,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # --------------------------------------------------------
    # Relationship
    # --------------------------------------------------------

    question: Mapped["InterviewQuestion"] = relationship(
        "InterviewQuestion",
        back_populates="answer",
    )


# ============================================================
# INTEGRITY EVENT
# ============================================================

class IntegrityEvent(Base):
    __tablename__ = "interview_integrity_events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "interview_sessions.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    # --------------------------------------------------------
    # Event
    # --------------------------------------------------------

    event_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
    )

    severity: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="low",
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    duration_seconds: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    # --------------------------------------------------------
    # Integrity action
    # --------------------------------------------------------

    warning_issued: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    penalty: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.0,
    )

    # --------------------------------------------------------
    # Extra detection metadata
    # --------------------------------------------------------

    metadata_json: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    session: Mapped["InterviewSession"] = relationship(
        "InterviewSession",
        back_populates="integrity_events",
    )

    integrity_status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="clean",
    )

    termination_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
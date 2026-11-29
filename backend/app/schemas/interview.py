from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


# ============================================================
# ENUM-LIKE CONSTANTS
# ============================================================

INTERVIEW_CATEGORIES = {
    "communication",
    "behavioral",
    "technical",
    "problem_solving",
}


INTERVIEW_STATUSES = {
    "created",
    "starting",
    "intro",
    "in_progress",
    "evaluating",
    "completed",
    "failed",
}


# ============================================================
# START INTERVIEW
# ============================================================

class InterviewStartResponse(BaseModel):
    session_id: str
    status: str
    room_name: str | None = None
    total_questions: int = 0


# ============================================================
# QUESTION
# ============================================================

class InterviewQuestionResponse(BaseModel):
    id: str
    question_number: int
    category: str
    difficulty: str
    question_text: str

    skill: str | None = None
    project: str | None = None

    is_follow_up: bool = False

    asked_at: datetime | None = None


# ============================================================
# ANSWER SUBMISSION
# ============================================================

class InterviewAnswerRequest(BaseModel):
    question_id: str

    transcript: str = Field(
        min_length=1,
        max_length=10000,
    )

    response_duration_seconds: float | None = Field(
        default=None,
        ge=0,
    )


# ============================================================
# ANSWER EVALUATION
# ============================================================

class InterviewEvaluationResponse(BaseModel):
    score: float

    correctness_score: float
    conceptual_clarity_score: float
    depth_score: float
    relevance_score: float
    communication_score: float

    is_correct: bool

    evaluation: str

    strengths: list[str] = Field(
        default_factory=list
    )

    weaknesses: list[str] = Field(
        default_factory=list
    )

    missing_concepts: list[str] = Field(
        default_factory=list
    )


# ============================================================
# INTEGRITY EVENT
# ============================================================

class IntegrityEventRequest(BaseModel):
    event_type: str

    severity: str = "low"

    description: str | None = None

    duration_seconds: float | None = Field(
        default=None,
        ge=0,
    )

    metadata: dict[str, Any] | None = None


# ============================================================
# INTERVIEW RESULT
# ============================================================

class InterviewResultResponse(BaseModel):
    session_id: str

    status: str

    total_questions: int

    technical_score: float | None = None
    communication_score: float | None = None
    behavioral_score: float | None = None
    problem_solving_score: float | None = None

    integrity_score: float | None = None

    cheating_penalty: float = 0.0

    overall_score: float | None = None

    warning_count: int = 0
from datetime import datetime, timezone
from math import isfinite

from sqlalchemy.orm import Session

from app.models.interview import (
    InterviewSession,
    InterviewQuestion,
    InterviewAnswer,
)

from app.services.interview.answer_evaluator import (
    evaluate_interview_answer,
    AnswerEvaluationError,
)


class AnswerSubmissionError(Exception):
    """
    Controlled application-level error for answer submission.
    """
    pass


MAX_TRANSCRIPT_LENGTH = 10_000
MAX_RESPONSE_DURATION_SECONDS = 60 * 60  # 1 hour


def _validate_transcript(
    transcript: str,
) -> str:

    if not transcript:
        raise AnswerSubmissionError(
            "Answer transcript cannot be empty"
        )

    transcript = transcript.strip()

    if not transcript:
        raise AnswerSubmissionError(
            "Answer transcript cannot be empty"
        )

    if len(transcript) > MAX_TRANSCRIPT_LENGTH:
        raise AnswerSubmissionError(
            "Answer transcript is too long"
        )

    return transcript


def _validate_response_duration(
    response_duration_seconds: float | None,
) -> float | None:

    if response_duration_seconds is None:
        return None

    try:
        duration = float(
            response_duration_seconds
        )
    except (
        TypeError,
        ValueError,
    ):
        raise AnswerSubmissionError(
            "Invalid response duration"
        )

    if not isfinite(duration):
        raise AnswerSubmissionError(
            "Invalid response duration"
        )

    if duration < 0:
        raise AnswerSubmissionError(
            "Response duration cannot be negative"
        )

    if duration > MAX_RESPONSE_DURATION_SECONDS:
        raise AnswerSubmissionError(
            "Response duration is invalid"
        )

    return round(
        duration,
        2,
    )


def _build_question_data(
    question: InterviewQuestion,
) -> dict:

    return {
        "question_text": (
            question.question_text
        ),
        "category": question.category,
        "difficulty": question.difficulty,
        "skill": question.skill,
        "project": question.project,
        "expected_concepts": (
            question.expected_concepts
            or []
        ),
    }


def _validate_evaluation(
    evaluation: dict,
) -> None:

    required_fields = (
        "score",
        "correctness_score",
        "conceptual_clarity_score",
        "depth_score",
        "relevance_score",
        "communication_score",
        "is_correct",
        "evaluation",
        "strengths",
        "weaknesses",
        "missing_concepts",
    )

    missing_fields = [
        field
        for field in required_fields
        if field not in evaluation
    ]

    if missing_fields:
        raise AnswerSubmissionError(
            "Interview evaluation is incomplete"
        )

    try:

        score = float(
            evaluation["score"]
        )

        correctness = float(
            evaluation[
                "correctness_score"
            ]
        )

        clarity = float(
            evaluation[
                "conceptual_clarity_score"
            ]
        )

        depth = float(
            evaluation[
                "depth_score"
            ]
        )

        relevance = float(
            evaluation[
                "relevance_score"
            ]
        )

        communication = float(
            evaluation[
                "communication_score"
            ]
        )

    except (
        TypeError,
        ValueError,
    ):
        raise AnswerSubmissionError(
            "Interview evaluation contains invalid scores"
        )

    scores = (
        score,
        correctness,
        clarity,
        depth,
        relevance,
        communication,
    )

    if not all(
        isfinite(value)
        for value in scores
    ):
        raise AnswerSubmissionError(
            "Interview evaluation contains invalid scores"
        )

    if not all(
        0.0 <= value <= 100.0
        for value in (
            correctness,
            clarity,
            depth,
            relevance,
            communication,
        )
    ):
        raise AnswerSubmissionError(
            "Interview evaluation scores are out of range"
        )

    if not (
        0.0 <= score <= 100.0
    ):
        raise AnswerSubmissionError(
            "Interview score is out of range"
        )

    if not isinstance(
        evaluation["is_correct"],
        bool,
    ):
        raise AnswerSubmissionError(
            "Interview correctness value is invalid"
        )

    if not isinstance(
        evaluation["strengths"],
        list,
    ):
        raise AnswerSubmissionError(
            "Interview strengths are invalid"
        )

    if not isinstance(
        evaluation["weaknesses"],
        list,
    ):
        raise AnswerSubmissionError(
            "Interview weaknesses are invalid"
        )

    if not isinstance(
        evaluation["missing_concepts"],
        list,
    ):
        raise AnswerSubmissionError(
            "Interview missing concepts are invalid"
        )


def _build_answer(
    question: InterviewQuestion,
    transcript: str,
    response_duration_seconds: float | None,
    evaluation: dict,
) -> InterviewAnswer:

    return InterviewAnswer(
        question_id=question.id,

        transcript=transcript,

        response_duration_seconds=(
            response_duration_seconds
        ),

        score=float(
            evaluation["score"]
        ),

        correctness_score=float(
            evaluation[
                "correctness_score"
            ]
        ),

        conceptual_clarity_score=float(
            evaluation[
                "conceptual_clarity_score"
            ]
        ),

        depth_score=float(
            evaluation[
                "depth_score"
            ]
        ),

        relevance_score=float(
            evaluation[
                "relevance_score"
            ]
        ),

        communication_score=float(
            evaluation[
                "communication_score"
            ]
        ),

        is_correct=bool(
            evaluation["is_correct"]
        ),

        evaluation=str(
            evaluation["evaluation"]
        ).strip(),

        strengths=[
            str(item)
            for item
            in evaluation["strengths"]
        ],

        weaknesses=[
            str(item)
            for item
            in evaluation["weaknesses"]
        ],

        missing_concepts=[
            str(item)
            for item
            in evaluation["missing_concepts"]
        ],

        answered_at=datetime.now(
            timezone.utc
        ),
    )


def _serialize_answer(
    answer: InterviewAnswer,
    question: InterviewQuestion,
) -> dict:

    return {
        "answer_id": str(
            answer.id
        ),

        "question_id": str(
            question.id
        ),

        "question_number": (
            question.question_number
        ),

        "category": (
            question.category
        ),

        "score": float(
            answer.score or 0
        ),

        "correctness_score": float(
            answer.correctness_score or 0
        ),

        "conceptual_clarity_score": float(
            answer.conceptual_clarity_score or 0
        ),

        "depth_score": float(
            answer.depth_score or 0
        ),

        "relevance_score": float(
            answer.relevance_score or 0
        ),

        "communication_score": float(
            answer.communication_score or 0
        ),

        "is_correct": bool(
            answer.is_correct
        ),

        "evaluation": (
            answer.evaluation
        ),

        "strengths": (
            answer.strengths or []
        ),

        "weaknesses": (
            answer.weaknesses or []
        ),

        "missing_concepts": (
            answer.missing_concepts or []
        ),

        "response_duration_seconds": (
            answer.response_duration_seconds
        ),

        "answered_at": (
            answer.answered_at
        ),
    }


def submit_interview_answer(
    db: Session,
    session: InterviewSession,
    question: InterviewQuestion,
    transcript: str,
    response_duration_seconds: float | None = None,
) -> dict:

    # ========================================================
    # 1. BASIC VALIDATION
    # ========================================================

    if session.status != "active":
        raise AnswerSubmissionError(
            "Interview session is not active"
        )

    if question.session_id != session.id:
        raise AnswerSubmissionError(
            "Question does not belong to this interview session"
        )

    if (
        question.question_number
        != session.current_question_number
    ):
        raise AnswerSubmissionError(
            "This is not the current interview question"
        )

    transcript = _validate_transcript(
        transcript
    )

    response_duration_seconds = (
        _validate_response_duration(
            response_duration_seconds
        )
    )

    # ========================================================
    # 2. CHECK WHETHER ALREADY ANSWERED
    # ========================================================

    existing_answer = (
        db.query(InterviewAnswer)
        .filter(
            InterviewAnswer.question_id
            == question.id
        )
        .first()
    )

    if existing_answer:

        raise AnswerSubmissionError(
            "This question has already been answered"
        )

    # ========================================================
    # 3. PREPARE QUESTION CONTEXT
    # ========================================================

    question_data = (
        _build_question_data(
            question
        )
    )

    # ========================================================
    # 4. AI EVALUATION
    # ========================================================
    #
    # IMPORTANT:
    # Do not keep a DB transaction open while
    # waiting for the LLM.
    #
    # ========================================================

    try:

        evaluation = (
            evaluate_interview_answer(
                question=question_data,
                transcript=transcript,
                candidate_context=(
                    session.candidate_context
                ),
            )
        )

    except AnswerEvaluationError as exc:

        raise AnswerSubmissionError(
            "Unable to evaluate the interview answer"
        ) from exc

    except Exception as exc:

        raise AnswerSubmissionError(
            "Interview answer evaluation failed"
        ) from exc

    # ========================================================
    # 5. VALIDATE AI RESULT
    # ========================================================

    if not isinstance(
        evaluation,
        dict,
    ):
        raise AnswerSubmissionError(
            "Invalid interview evaluation"
        )

    _validate_evaluation(
        evaluation
    )

    # ========================================================
    # 6. RE-CHECK DB STATE
    # ========================================================
    #
    # The AI call happened outside the transaction.
    # Therefore another request could theoretically
    # submit the same question while evaluation was running.
    #
    # Re-check immediately before persistence.
    #
    # ========================================================

    db.expire(
        question,
        [
            "answer",
        ],
    )

    current_question = (
        db.query(InterviewQuestion)
        .filter(
            InterviewQuestion.id
            == question.id
        )
        .first()
    )

    if current_question is None:

        raise AnswerSubmissionError(
            "Interview question no longer exists"
        )

    if (
        current_question.session_id
        != session.id
    ):

        raise AnswerSubmissionError(
            "Question does not belong to this interview session"
        )

    if (
        current_question.question_number
        != session.current_question_number
    ):

        raise AnswerSubmissionError(
            "This question is no longer the active question"
        )

    existing_answer = (
        db.query(InterviewAnswer)
        .filter(
            InterviewAnswer.question_id
            == current_question.id
        )
        .first()
    )

    if existing_answer:

        raise AnswerSubmissionError(
            "This question has already been answered"
        )

    # ========================================================
    # 7. CREATE ANSWER
    # ========================================================

    answer = _build_answer(
        question=current_question,
        transcript=transcript,
        response_duration_seconds=(
            response_duration_seconds
        ),
        evaluation=evaluation,
    )

    # ========================================================
    # 8. PERSIST ANSWER
    # ========================================================

    try:

        db.add(answer)

        db.flush()

        db.commit()

        db.refresh(answer)

    except Exception as exc:

        db.rollback()

        raise AnswerSubmissionError(
            "Failed to save interview answer"
        ) from exc

    # ========================================================
    # 9. RETURN STABLE API RESPONSE
    # ========================================================

    return _serialize_answer(
        answer=answer,
        question=current_question,
    )
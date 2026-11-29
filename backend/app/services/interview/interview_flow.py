from sqlalchemy.orm import Session

from app.models.interview import (
    InterviewSession,
    InterviewQuestion,
)

from app.services.interview.answer_evaluator import (
    evaluate_interview_answer,
    AnswerEvaluationError,
)

from app.services.interview.result_calculator import (
    calculate_category_scores,
    calculate_weighted_overall,
)


INITIAL_EVALUATION_LIMIT = 6
PASS_THRESHOLD = 70.0
MIN_CATEGORY_THRESHOLD = 60.0


def calculate_initial_score(
    db: Session,
    session: InterviewSession,
) -> float:

    category_scores = calculate_category_scores(
        session=session,
        max_question_number=6,
    )

    return calculate_weighted_overall(
        category_scores
    )


def should_complete_after_six(
    db: Session,
    session: InterviewSession,
) -> bool:

    answered_count = sum(
        1
        for question in session.questions
        if (
            question.question_number <= 6
            and question.answer is not None
        )
    )

    if answered_count < 6:
        return False

    category_scores = calculate_category_scores(
        session=session,
        max_question_number=6,
    )

    required_categories = [
        "technical",
        "communication",
        "behavioral",
        "problem_solving",
    ]

    # All four dimensions must have been assessed.
    for category in required_categories:

        if category_scores.get(
            category,
            0.0,
        ) <= 0:

            return False

    overall = calculate_weighted_overall(
        category_scores
    )

    weakest_category = min(
        category_scores.values()
    )

    return (
        overall >= PASS_THRESHOLD
        and weakest_category >= MIN_CATEGORY_THRESHOLD
    )


def has_completed_initial_evaluation(
    db: Session,
    session: InterviewSession,
) -> bool:

    answered_count = sum(
        1
        for question in session.questions
        if (
            question.question_number <= 6
            and question.answer is not None
        )
    )

    return answered_count >= 6


# ============================================================
# COMPATIBILITY FUNCTION
# ============================================================
#
# routes/interview.py abhi evaluate_answer() import kar raha hai.
# Isliye route ko break kiye bina evaluator ko centralize kar rahe hain.
# ============================================================

def evaluate_answer(
    db: Session,
    session: InterviewSession,
    question: InterviewQuestion,
    transcript: str,
    response_duration_seconds: float | None = None,
):
    """
    Evaluate one interview answer.

    This function intentionally does NOT save the answer.
    Persistence is handled by answer_service.py.

    Kept here as a compatibility layer for routes/interview.py.
    """

    if session.status != "active":
        raise ValueError(
            "Interview session is not active"
        )

    if question.session_id != session.id:
        raise ValueError(
            "Question does not belong to this interview"
        )

    if (
        question.question_number
        != session.current_question_number
    ):
        raise ValueError(
            "This is not the current interview question"
        )

    if not transcript or not transcript.strip():
        raise ValueError(
            "Answer transcript cannot be empty"
        )

    if question.answer is not None:
        raise ValueError(
            "This question has already been answered"
        )

    question_data = {
        "question_text": question.question_text,
        "category": question.category,
        "difficulty": question.difficulty,
        "skill": question.skill,
        "project": question.project,
        "expected_concepts": (
            question.expected_concepts or []
        ),
    }

    try:

        return evaluate_interview_answer(
            question=question_data,
            transcript=transcript.strip(),
            candidate_context=(
                session.candidate_context
            ),
        )

    except AnswerEvaluationError:
        raise
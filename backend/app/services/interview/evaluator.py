from typing import Any

from app.services.interview.answer_evaluator import (
    AnswerEvaluationError,
    evaluate_interview_answer,
)


def evaluate_answer(
    question: dict[str, Any],
    transcript: str,
    candidate_context: dict[str, Any] | None = None,
) -> dict[str, Any]:

    return evaluate_interview_answer(
        question=question,
        transcript=transcript,
        candidate_context=candidate_context,
    )


__all__ = [
    "AnswerEvaluationError",
    "evaluate_answer",
    "evaluate_interview_answer",
]
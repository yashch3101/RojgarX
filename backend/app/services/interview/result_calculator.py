from sqlalchemy.orm import Session

from app.models.interview import (
    InterviewSession,
)


CATEGORY_WEIGHTS = {
    "technical": 0.35,
    "communication": 0.20,
    "problem_solving": 0.25,
    "behavioral": 0.20,
}


REQUIRED_CATEGORIES = (
    "technical",
    "communication",
    "behavioral",
    "problem_solving",
)


def _average(
    values: list[float],
) -> float:

    if not values:
        return 0.0

    return round(
        sum(values) / len(values),
        2,
    )


def calculate_category_scores(
    session: InterviewSession,
    max_question_number: int | None = None,
) -> dict[str, float]:

    buckets = {
        "technical": [],
        "communication": [],
        "behavioral": [],
        "problem_solving": [],
    }

    for question in session.questions:

        if (
            max_question_number is not None
            and question.question_number
            > max_question_number
        ):
            continue

        if question.answer is None:
            continue

        category = question.category

        if category not in buckets:
            continue

        buckets[
            category
        ].append(
            float(
                question.answer.score
                or 0
            )
        )

    return {
        category: _average(
            values
        )
        for category, values
        in buckets.items()
    }


def calculate_weighted_overall(
    category_scores: dict[str, float],
) -> float:

    total = 0.0

    for category, weight in (
        CATEGORY_WEIGHTS.items()
    ):

        score = float(
            category_scores.get(
                category,
                0.0,
            )
        )

        total += (
            score * weight
        )

    return round(
        total,
        2,
    )


def calculate_interview_result(
    db: Session,
    session: InterviewSession,
):

    category_scores = (
        calculate_category_scores(
            session
        )
    )

    # New production sessions always have
    # all four categories after Q6.
    missing_categories = [
        category
        for category in REQUIRED_CATEGORIES
        if not any(
            question.category == category
            and question.answer is not None
            for question in session.questions
        )
    ]

    # Never silently produce a misleading result.
    if missing_categories:

        raise ValueError(
            "Interview result cannot be finalized. "
            "Missing assessed categories: "
            + ", ".join(
                missing_categories
            )
        )

    overall = (
        calculate_weighted_overall(
            category_scores
        )
    )

    cheating_penalty = float(
        session.cheating_penalty or 0
    )

    integrity_score = max(
        0.0,
        100.0 - cheating_penalty,
    )

    final_score = max(
        0.0,
        round(
            overall
            - cheating_penalty,
            2,
        ),
    )

    session.technical_score = (
        category_scores[
            "technical"
        ]
    )

    session.communication_score = (
        category_scores[
            "communication"
        ]
    )

    session.behavioral_score = (
        category_scores[
            "behavioral"
        ]
    )

    session.problem_solving_score = (
        category_scores[
            "problem_solving"
        ]
    )

    session.integrity_score = (
        integrity_score
    )

    session.overall_score = (
        final_score
    )

    db.commit()
    db.refresh(session)

    return {
        "technical_score": (
            session.technical_score
        ),

        "communication_score": (
            session.communication_score
        ),

        "behavioral_score": (
            session.behavioral_score
        ),

        "problem_solving_score": (
            session.problem_solving_score
        ),

        "overall_score": (
            session.overall_score
        ),

        "integrity_score": (
            session.integrity_score
        ),

        "cheating_penalty": (
            cheating_penalty
        ),

        "warning_count": (
            session.warning_count
        ),

        "category_weights": (
            CATEGORY_WEIGHTS
        ),
    }
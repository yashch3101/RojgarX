from dataclasses import dataclass


VALID_CATEGORIES = {
    "technical",
    "communication",
    "problem_solving",
    "behavioral",
}


@dataclass(frozen=True)
class QuestionPlan:
    category: str
    scope: str
    block: str
    position: int


INITIAL_PLAN = [
    QuestionPlan(
        category="behavioral",
        scope="general",
        block="opening",
        position=1,
    ),

    QuestionPlan(
        category="communication",
        scope="general",
        block="opening",
        position=2,
    ),

    QuestionPlan(
        category="technical",
        scope="project",
        block="technical",
        position=3,
    ),

    QuestionPlan(
        category="technical",
        scope="general",
        block="technical",
        position=4,
    ),

    QuestionPlan(
        category="problem_solving",
        scope="general",
        block="problem_solving",
        position=5,
    ),

    QuestionPlan(
        category="technical",
        scope="mixed",
        block="technical",
        position=6,
    ),
]


def get_initial_plan() -> list[QuestionPlan]:
    return list(INITIAL_PLAN)


def get_initial_question_plan(
    question_number: int,
) -> QuestionPlan:

    if not 1 <= question_number <= 6:
        raise ValueError(
            "Initial question number must be between 1 and 6"
        )

    return INITIAL_PLAN[
        question_number - 1
    ]


def get_adaptive_category(
    category_scores: dict[str, float | None],
    category_counts: dict[str, int] | None = None,
    last_category: str | None = None,
) -> str:

    category_counts = (
        category_counts or {}
    )

    # Maximum category counts for 10-question interview.
    limits = {
        "technical": 4,
        "communication": 2,
        "behavioral": 2,
        "problem_solving": 2,
    }

    candidates = []

    for category in VALID_CATEGORIES:

        count = category_counts.get(
            category,
            0,
        )

        if count >= limits[category]:
            continue

        score = category_scores.get(
            category
        )

        if score is None:
            score = 0.0

        candidates.append(
            (
                float(score),
                category,
            )
        )

    if not candidates:
        return "problem_solving"

    # Avoid unnecessarily repeating the same category.
    non_repeated = [
        item
        for item in candidates
        if item[1] != last_category
    ]

    if non_repeated:
        candidates = non_repeated

    priority = {
        "problem_solving": 0,
        "technical": 1,
        "communication": 2,
        "behavioral": 3,
    }

    candidates.sort(
        key=lambda item: (
            item[0],
            priority[item[1]],
        )
    )

    return candidates[0][1]
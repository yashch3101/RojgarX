from dataclasses import dataclass


@dataclass(frozen=True)
class CategoryRule:
    min_consecutive: int
    max_consecutive: int


CATEGORY_RULES = {

    # --------------------------------------------------------
    # Technical
    # --------------------------------------------------------
    "technical": CategoryRule(
        min_consecutive=0,
        max_consecutive=2,
    ),

    # --------------------------------------------------------
    # Communication
    # --------------------------------------------------------
    "communication": CategoryRule(
        min_consecutive=0,
        max_consecutive=1,
    ),

    # --------------------------------------------------------
    # Behavioral
    # --------------------------------------------------------
    "behavioral": CategoryRule(
        min_consecutive=0,
        max_consecutive=1,
    ),

    # --------------------------------------------------------
    # Problem solving
    # --------------------------------------------------------
    "problem_solving": CategoryRule(
        min_consecutive=0,
        max_consecutive=1,
    ),
}


def get_category_rule(
    category: str,
) -> CategoryRule:

    if category not in CATEGORY_RULES:
        raise ValueError(
            f"Unsupported interview category: {category}"
        )

    return CATEGORY_RULES[category]
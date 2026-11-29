from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.interview import (
    InterviewSession,
    InterviewQuestion,
)

from app.services.interview.context_builder import (
    build_candidate_context,
)

from app.services.interview.question_generator import (
    generate_interview_question,
    QuestionGenerationError,
)

from app.services.interview.category_planner import (
    get_initial_question_plan,
    get_adaptive_category,
)


# ============================================================
# CONSTANTS
# ============================================================

MAX_QUESTIONS = 10
INITIAL_QUESTIONS = 6

VALID_CATEGORIES = {
    "technical",
    "communication",
    "behavioral",
    "problem_solving",
}

VALID_SCOPES = {
    "general",
    "project",
    "mixed",
}


# ============================================================
# CATEGORY COUNTERS
# ============================================================


def _increment_category_counter(
    session: InterviewSession,
    category: str,
) -> None:

    if category == "technical":

        session.technical_question_count = (
            int(
                session.technical_question_count or 0
            )
            + 1
        )

    elif category == "communication":

        session.communication_question_count = (
            int(
                session.communication_question_count or 0
            )
            + 1
        )

    elif category == "behavioral":

        session.behavioral_question_count = (
            int(
                session.behavioral_question_count or 0
            )
            + 1
        )

    elif category == "problem_solving":

        session.problem_solving_question_count = (
            int(
                session.problem_solving_question_count or 0
            )
            + 1
        )

    else:

        raise ValueError(
            f"Unsupported interview category: {category}"
        )


# ============================================================
# CATEGORY COUNTS
# ============================================================


def _category_counts(
    session: InterviewSession,
) -> dict[str, int]:

    return {
        "technical": int(
            session.technical_question_count or 0
        ),

        "communication": int(
            session.communication_question_count or 0
        ),

        "behavioral": int(
            session.behavioral_question_count or 0
        ),

        "problem_solving": int(
            session.problem_solving_question_count or 0
        ),
    }


# ============================================================
# CATEGORY SCORES
# ============================================================


def _category_scores(
    session: InterviewSession,
) -> dict[str, float]:

    buckets: dict[str, list[float]] = {
        "technical": [],
        "communication": [],
        "behavioral": [],
        "problem_solving": [],
    }

    for question in session.questions:

        if question.answer is None:
            continue

        category = question.category

        if category not in buckets:
            continue

        score = float(
            question.answer.score or 0
        )

        score = max(
            0.0,
            min(
                100.0,
                score,
            ),
        )

        buckets[category].append(
            score
        )

    return {
        category: (
            round(
                sum(values) / len(values),
                2,
            )
            if values
            else 0.0
        )
        for category, values in buckets.items()
    }


# ============================================================
# PROJECT SELECTION
# ============================================================


def _select_project(
    session: InterviewSession,
    prefer_unused: bool = True,
) -> str | None:

    context = (
        session.candidate_context
        or {}
    )

    if not isinstance(
        context,
        dict,
    ):
        return None

    projects = context.get(
        "projects",
        [],
    )

    if not isinstance(
        projects,
        list,
    ):
        return None

    project_names: list[str] = []

    for project in projects:

        if not isinstance(
            project,
            dict,
        ):
            continue

        name = project.get(
            "name"
        )

        if (
            isinstance(name, str)
            and name.strip()
        ):

            clean_name = name.strip()

            if clean_name not in project_names:

                project_names.append(
                    clean_name
                )

    if not project_names:
        return None

    used_projects = {
        question.project
        for question in session.questions
        if (
            isinstance(
                question.project,
                str,
            )
            and question.project.strip()
        )
    }

    if prefer_unused:

        for project_name in project_names:

            if project_name not in used_projects:

                return project_name

    # Deterministic rotation.
    index = (
        int(
            session.total_questions or 0
        )
        % len(project_names)
    )

    return project_names[index]


# ============================================================
# QUESTION PLAN VALIDATION
# ============================================================


def _validate_plan(
    category: str,
    scope: str,
    target_project: str | None,
) -> None:

    if category not in VALID_CATEGORIES:

        raise ValueError(
            f"Invalid interview category: "
            f"{category}"
        )

    if scope not in VALID_SCOPES:

        raise ValueError(
            f"Invalid interview question scope: "
            f"{scope}"
        )

    if scope in {
        "project",
        "mixed",
    }:

        if not target_project:

            raise ValueError(
                f"Question scope '{scope}' "
                "requires a target project"
            )

    if scope == "general":

        if target_project is not None:

            raise ValueError(
                "General question cannot have "
                "a target project"
            )


# ============================================================
# GENERATED QUESTION VALIDATION
# ============================================================


def _validate_generated_question(
    generated: dict,
    *,
    expected_category: str,
    expected_scope: str,
    target_project: str | None,
    question_number: int,
) -> None:

    if not isinstance(
        generated,
        dict,
    ):

        raise QuestionGenerationError(
            "AI returned an invalid question object"
        )

    question_text = generated.get(
        "question_text"
    )

    if (
        not isinstance(
            question_text,
            str,
        )
        or not question_text.strip()
    ):

        raise QuestionGenerationError(
            "AI returned an empty question"
        )

    if len(
        question_text.strip()
    ) > 2000:

        raise QuestionGenerationError(
            "Generated question is too long"
        )

    generated_category = generated.get(
        "category"
    )

    if generated_category != expected_category:

        raise QuestionGenerationError(
            "AI generated a category different "
            "from the planned category"
        )

    generated_scope = generated.get(
        "question_scope"
    )

    if generated_scope != expected_scope:

        raise QuestionGenerationError(
            "AI generated a scope different "
            "from the planned scope"
        )

    generated_project = generated.get(
        "project"
    )

    if expected_scope in {
        "project",
        "mixed",
    }:

        if not target_project:

            raise QuestionGenerationError(
                "Project scope requires a target project"
            )

        if not isinstance(
            generated_project,
            str,
        ):

            raise QuestionGenerationError(
                "AI did not return the expected project"
            )

        if (
            generated_project.strip()
            != target_project.strip()
        ):

            raise QuestionGenerationError(
                "AI generated a different project "
                "than the requested project"
            )

    elif expected_scope == "general":

        if generated_project:

            raise QuestionGenerationError(
                "General question unexpectedly "
                "references a project"
            )

    # --------------------------------------------------------
    # Question number sanity
    # --------------------------------------------------------

    generated_number = generated.get(
        "question_number"
    )

    if generated_number is not None:

        try:

            if int(
                generated_number
            ) != question_number:

                raise QuestionGenerationError(
                    "AI generated an incorrect "
                    "question number"
                )

        except (
            TypeError,
            ValueError,
        ):

            raise QuestionGenerationError(
                "AI returned an invalid question number"
            )


# ============================================================
# DUPLICATE QUESTION DETECTION
# ============================================================


def _is_duplicate_question(
    session: InterviewSession,
    question_text: str,
) -> bool:

    normalized_new = " ".join(
        question_text
        .strip()
        .lower()
        .split()
    )

    if not normalized_new:
        return True

    for question in session.questions:

        normalized_existing = " ".join(
            question.question_text
            .strip()
            .lower()
            .split()
        )

        if normalized_existing == normalized_new:

            return True

    return False


# ============================================================
# NEXT QUESTION SPEC
# ============================================================


def _get_next_spec(
    session: InterviewSession,
) -> tuple[
    str,
    str,
    str | None,
]:

    next_number = (
        int(
            session.total_questions or 0
        )
        + 1
    )

    # --------------------------------------------------------
    # Initial 6 questions
    # --------------------------------------------------------

    if next_number <= INITIAL_QUESTIONS:

        plan = get_initial_question_plan(
            next_number
        )

        category = plan.category
        scope = plan.scope
        target_project = None

        if scope in {
            "project",
            "mixed",
        }:

            target_project = _select_project(
                session,
                prefer_unused=True,
            )

            # No candidate projects.
            # Safely fall back to general scope.
            if (
                target_project is None
                and category == "technical"
            ):

                scope = "general"

        _validate_plan(
            category,
            scope,
            target_project,
        )

        return (
            category,
            scope,
            target_project,
        )

    # --------------------------------------------------------
    # Adaptive round
    # --------------------------------------------------------

    scores = _category_scores(
        session
    )

    counts = _category_counts(
        session
    )

    category = get_adaptive_category(
        category_scores=scores,
        category_counts=counts,
        last_category=session.current_category,
    )

    if category not in VALID_CATEGORIES:

        raise ValueError(
            "Adaptive category planner returned "
            f"invalid category: {category}"
        )

    scope = "general"
    target_project = None

    # --------------------------------------------------------
    # Technical adaptive questions
    # --------------------------------------------------------

    if category == "technical":

        technical_questions = [
            question
            for question in session.questions
            if question.category == "technical"
        ]

        project_question_count = sum(
            1
            for question
            in technical_questions
            if question.project
        )

        # Alternate between project-grounded
        # and general technical questions.
        if (
            project_question_count
            < len(technical_questions)
            and (
                int(
                    session.total_questions or 0
                )
                % 2
                == 1
            )
        ):

            target_project = _select_project(
                session,
                prefer_unused=True,
            )

            if target_project:

                scope = "project"

    _validate_plan(
        category,
        scope,
        target_project,
    )

    return (
        category,
        scope,
        target_project,
    )


# ============================================================
# CREATE INTERVIEW SESSION
# ============================================================


def create_interview_session(
    db: Session,
    profile_id,
) -> tuple[
    InterviewSession,
    InterviewQuestion,
]:

    if profile_id is None:

        raise ValueError(
            "profile_id is required to start an interview"
        )

    # --------------------------------------------------------
    # Build immutable candidate snapshot
    # --------------------------------------------------------

    candidate_context = (
        build_candidate_context(
            db=db,
            profile_id=profile_id,
        )
    )

    if not isinstance(
        candidate_context,
        dict,
    ):

        raise ValueError(
            "Candidate context could not be created"
        )

    # --------------------------------------------------------
    # Create session
    # --------------------------------------------------------

    session = InterviewSession(
        profile_id=profile_id,

        status="active",

        current_question_number=0,

        total_questions=0,

        current_category=None,

        candidate_context=candidate_context,

        warning_count=0,

        cheating_penalty=0.0,

        integrity_score=100.0,
    )

    db.add(session)
    db.flush()

    try:

        (
            category,
            scope,
            target_project,
        ) = _get_next_spec(
            session
        )

        generated = (
            generate_interview_question(
                candidate_context=candidate_context,

                category=category,

                question_number=1,

                previous_questions=[],

                is_follow_up=False,

                question_scope=scope,

                target_project=target_project,
            )
        )

        _validate_generated_question(
            generated,

            expected_category=category,

            expected_scope=scope,

            target_project=target_project,

            question_number=1,
        )

        question_text = (
            generated[
                "question_text"
            ].strip()
        )

        if _is_duplicate_question(
            session,
            question_text,
        ):

            raise QuestionGenerationError(
                "Generated question is duplicated"
            )

        # ----------------------------------------------------
        # Create question
        # ----------------------------------------------------

        question = InterviewQuestion(
            session_id=session.id,

            question_number=1,

            category=category,

            difficulty=generated.get(
                "difficulty",
                "medium",
            ),

            question_text=question_text,

            skill=generated.get(
                "skill"
            ),

            project=generated.get(
                "project"
            ),

            expected_concepts=generated.get(
                "expected_concepts",
                [],
            ),

            generation_reason=generated.get(
                "generation_reason"
            ),

            is_follow_up=bool(
                generated.get(
                    "is_follow_up",
                    False,
                )
            ),

            asked_at=datetime.now(
                timezone.utc
            ),
        )

        db.add(question)

        # ----------------------------------------------------
        # Update session state
        # ----------------------------------------------------

        session.current_question_number = 1

        session.total_questions = 1

        session.current_category = (
            category
        )

        _increment_category_counter(
            session,
            category,
        )

        session.started_at = (
            datetime.now(
                timezone.utc
            )
        )

        # ----------------------------------------------------
        # Persist atomically
        # ----------------------------------------------------

        db.commit()

        db.refresh(session)

        db.refresh(question)

        return (
            session,
            question,
        )

    except QuestionGenerationError:

        db.rollback()
        raise

    except Exception:

        db.rollback()
        raise


# ============================================================
# GENERATE NEXT QUESTION
# ============================================================


def generate_next_question(
    db: Session,
    session: InterviewSession,
) -> InterviewQuestion:

    # --------------------------------------------------------
    # Session validation
    # --------------------------------------------------------

    if session is None:

        raise ValueError(
            "Interview session not found"
        )

    if session.status != "active":

        raise ValueError(
            "Interview session is not active"
        )

    current_total = int(
        session.total_questions or 0
    )

    current_number = int(
        session.current_question_number or 0
    )

    # --------------------------------------------------------
    # State consistency
    # --------------------------------------------------------

    if current_total < 0:

        raise ValueError(
            "Interview session has invalid "
            "question count"
        )

    if current_number != current_total:

        raise ValueError(
            "Interview session state is inconsistent"
        )

    if current_total >= MAX_QUESTIONS:

        raise ValueError(
            "Maximum interview questions reached"
        )

    next_number = (
        current_total + 1
    )

    if next_number > MAX_QUESTIONS:

        raise ValueError(
            "Maximum interview questions exceeded"
        )

    # --------------------------------------------------------
    # Current question must be answered before
    # generating another question.
    # --------------------------------------------------------

    if session.questions:

        latest_question = max(
            session.questions,
            key=lambda q: (
                q.question_number
            ),
        )

        if latest_question.answer is None:

            raise ValueError(
                "Current question must be answered "
                "before requesting the next question"
            )

    try:

        (
            category,
            scope,
            target_project,
        ) = _get_next_spec(
            session
        )

        # ----------------------------------------------------
        # Previous questions
        # ----------------------------------------------------

        previous_questions = [
            question.question_text
            for question in session.questions
            if (
                isinstance(
                    question.question_text,
                    str,
                )
                and question.question_text.strip()
            )
        ]

        # Keep prompt size controlled.
        previous_questions = (
            previous_questions[-10:]
        )

        # ----------------------------------------------------
        # Previous answer context
        # ----------------------------------------------------

        previous_question = None
        previous_answer = None

        if session.questions:

            last_question = max(
                session.questions,
                key=lambda q: (
                    q.question_number
                ),
            )

            previous_question = (
                last_question.question_text
            )

            if last_question.answer:

                previous_answer = (
                    last_question
                    .answer
                    .transcript
                )

        # ----------------------------------------------------
        # Generate
        # ----------------------------------------------------

        generated = (
            generate_interview_question(
                candidate_context=(
                    session.candidate_context
                    or {}
                ),

                category=category,

                question_number=next_number,

                previous_questions=(
                    previous_questions
                ),

                is_follow_up=False,

                previous_question=(
                    previous_question
                ),

                previous_answer=(
                    previous_answer
                ),

                question_scope=scope,

                target_project=target_project,
            )
        )

        # ----------------------------------------------------
        # Validate AI output
        # ----------------------------------------------------

        _validate_generated_question(
            generated,

            expected_category=category,

            expected_scope=scope,

            target_project=target_project,

            question_number=next_number,
        )

        question_text = (
            generated[
                "question_text"
            ].strip()
        )

        # ----------------------------------------------------
        # Duplicate protection
        # ----------------------------------------------------

        if _is_duplicate_question(
            session,
            question_text,
        ):

            raise QuestionGenerationError(
                "AI generated a duplicate interview question"
            )

        # ----------------------------------------------------
        # Create question
        # ----------------------------------------------------

        question = InterviewQuestion(
            session_id=session.id,

            question_number=next_number,

            category=category,

            difficulty=generated.get(
                "difficulty",
                "medium",
            ),

            question_text=question_text,

            skill=generated.get(
                "skill"
            ),

            project=generated.get(
                "project"
            ),

            expected_concepts=generated.get(
                "expected_concepts",
                [],
            ),

            generation_reason=generated.get(
                "generation_reason"
            ),

            is_follow_up=bool(
                generated.get(
                    "is_follow_up",
                    False,
                )
            ),

            asked_at=datetime.now(
                timezone.utc
            ),
        )

        db.add(question)

        # ----------------------------------------------------
        # Update session
        # ----------------------------------------------------

        session.current_question_number = (
            next_number
        )

        session.total_questions = (
            next_number
        )

        session.current_category = (
            category
        )

        _increment_category_counter(
            session,
            category,
        )

        # ----------------------------------------------------
        # Persist atomically
        # ----------------------------------------------------

        db.commit()

        db.refresh(question)

        db.refresh(session)

        return question

    except QuestionGenerationError:

        db.rollback()
        raise

    except Exception:

        db.rollback()
        raise


# ============================================================
# INITIAL CATEGORY HELPER
# ============================================================


def get_category_for_question(
    question_number: int,
) -> str:

    if not (
        1
        <= question_number
        <= INITIAL_QUESTIONS
    ):

        raise ValueError(
            "Questions after 6 are adaptive"
        )

    plan = get_initial_question_plan(
        question_number
    )

    category = plan.category

    if category not in VALID_CATEGORIES:

        raise ValueError(
            f"Invalid category returned "
            f"for question {question_number}"
        )

    return category
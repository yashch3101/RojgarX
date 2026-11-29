from sqlalchemy.orm import Session

from app.models.interview import (
    InterviewSession,
)

from app.services.interview.interview_engine import (
    generate_next_question,
)

from app.services.interview.interview_flow import (
    should_complete_after_six,
)

from app.services.interview.result_calculator import (
    calculate_interview_result,
)


INITIAL_LIMIT = 6
MAX_QUESTIONS = 10


class InterviewManagerError(Exception):
    """
    Controlled error for interview lifecycle operations.
    """
    pass


def _count_answered_questions(
    session: InterviewSession,
) -> int:

    return sum(
        1
        for question in session.questions
        if question.answer is not None
    )


def _complete_interview(
    db: Session,
    session: InterviewSession,
):
    """
    Finalize the interview and calculate the result.

    Result calculation happens before the final status commit
    so we do not intentionally leave a session marked completed
    when result calculation fails.
    """

    try:

        result = calculate_interview_result(
            db=db,
            session=session,
        )

        session.status = "completed"

        db.commit()

        db.refresh(session)

        return {
            "status": "completed",
            "result": result,
        }

    except Exception as exc:

        db.rollback()

        raise InterviewManagerError(
            "Unable to finalize interview"
        ) from exc


def _generate_next_question(
    db: Session,
    session: InterviewSession,
):
    """
    Generate the next interview question safely.
    """

    try:

        question = generate_next_question(
            db=db,
            session=session,
        )

        if question is None:

            raise InterviewManagerError(
                "Unable to generate the next interview question"
            )

        return question

    except InterviewManagerError:
        raise

    except Exception as exc:

        db.rollback()

        raise InterviewManagerError(
            "Failed to generate the next interview question"
        ) from exc


def process_after_answer(
    db: Session,
    session: InterviewSession,
):
    """
    Process interview state after an answer has been persisted.

    Flow:

        Answer saved
            ↓
        Count answered questions
            ↓
        Q6 evaluation
            ↓
        Complete OR continue
            ↓
        Q10 hard limit
            ↓
        Complete OR generate next question
    """

    # ========================================================
    # 1. BASIC SESSION VALIDATION
    # ========================================================

    if session is None:

        raise InterviewManagerError(
            "Interview session was not found"
        )

    # --------------------------------------------------------
    # Already completed
    # --------------------------------------------------------

    if session.status == "completed":

        try:

            result = calculate_interview_result(
                db=db,
                session=session,
            )

            return {
                "status": "completed",
                "result": result,
            }

        except Exception as exc:

            db.rollback()

            raise InterviewManagerError(
                "Unable to retrieve completed interview result"
            ) from exc

    # --------------------------------------------------------
    # Interview must be active before progressing
    # --------------------------------------------------------

    if session.status != "active":

        raise InterviewManagerError(
            "Interview session is not active"
        )

    # ========================================================
    # 2. COUNT ANSWERED QUESTIONS
    # ========================================================

    answered = _count_answered_questions(
        session
    )

    # Defensive protection against invalid state.
    if answered < 0:

        raise InterviewManagerError(
            "Invalid interview answer state"
        )

    # ========================================================
    # 3. INITIAL SIX-QUESTION EVALUATION
    # ========================================================

    if answered == INITIAL_LIMIT:

        try:

            should_complete = (
                should_complete_after_six(
                    db=db,
                    session=session,
                )
            )

        except Exception as exc:

            db.rollback()

            raise InterviewManagerError(
                "Unable to evaluate interview progression"
            ) from exc

        if should_complete:

            return _complete_interview(
                db=db,
                session=session,
            )

    # ========================================================
    # 4. HARD MAXIMUM
    # ========================================================

    if answered >= MAX_QUESTIONS:

        return _complete_interview(
            db=db,
            session=session,
        )

    # ========================================================
    # 5. CONTINUE INTERVIEW
    # ========================================================

    question = _generate_next_question(
        db=db,
        session=session,
    )

    return {
        "status": "continue",
        "question": question,
    }
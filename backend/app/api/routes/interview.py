import os
import tempfile
import uuid
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
)
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db

from app.models.profile import Profile
from app.models.user import User
from app.models.interview import (
    InterviewSession,
    InterviewQuestion,
    InterviewAnswer,
)

from app.schemas.interview import (
    InterviewAnswerRequest,
    IntegrityEventRequest,
)

from app.services.interview.interview_engine import (
    create_interview_session,
    generate_next_question,
)

from app.services.interview.answer_evaluator import (
    AnswerEvaluationError,
)

from app.services.interview.interview_flow import (
    evaluate_answer,
    calculate_initial_score,
    should_complete_after_six,
)

from app.services.interview.result_calculator import (
    calculate_interview_result,
)

from app.services.speech.transcription import (
    transcribe_audio,
    TranscriptionError,
)

from app.services.interview.integrity_engine import (
    process_integrity_event,
)


# ============================================================
# ROUTER
# ============================================================

router = APIRouter(
    prefix="/interview",
    tags=["Interview"],
)


# ============================================================
# CONSTANTS
# ============================================================

MAX_QUESTIONS = 10
INITIAL_EVALUATION_LIMIT = 6


# ============================================================
# HELPERS
# ============================================================


def get_user_profile(
    db: Session,
    user_id: uuid.UUID,
) -> Profile:

    profile = (
        db.query(Profile)
        .filter(
            Profile.user_id == user_id
        )
        .first()
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Profile not found",
        )

    return profile


def get_owned_session(
    db: Session,
    session_id: uuid.UUID,
    profile_id: uuid.UUID,
) -> InterviewSession:

    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.profile_id == profile_id,
        )
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found",
        )

    return session


# ============================================================
# SERIALIZERS
# ============================================================


def serialize_question(
    question: InterviewQuestion,
) -> dict:

    return {
        "id": str(question.id),
        "question_number": question.question_number,
        "category": question.category,
        "difficulty": question.difficulty,
        "question_text": question.question_text,
        "skill": question.skill,
        "project": question.project,
        "expected_concepts": (
            question.expected_concepts or []
        ),
        "is_follow_up": bool(
            question.is_follow_up
        ),
        "asked_at": question.asked_at,
        "answered_at": question.answered_at,
    }


def serialize_evaluation(
    answer: InterviewAnswer,
) -> dict:

    return {
        "score": answer.score,

        "correctness_score": (
            answer.correctness_score
        ),

        "conceptual_clarity_score": (
            answer.conceptual_clarity_score
        ),

        "depth_score": answer.depth_score,

        "relevance_score": (
            answer.relevance_score
        ),

        "communication_score": (
            answer.communication_score
        ),

        "is_correct": answer.is_correct,

        "evaluation": answer.evaluation,

        "strengths": (
            answer.strengths or []
        ),

        "weaknesses": (
            answer.weaknesses or []
        ),

        "missing_concepts": (
            answer.missing_concepts or []
        ),

        "integrity_penalty": (
            answer.integrity_penalty or 0.0
        ),
    }


# ============================================================
# INTERVIEW COMPLETION
# ============================================================


def complete_interview(
    db: Session,
    session: InterviewSession,
) -> InterviewSession:
    """
    Finalize interview using the centralized
    result calculator.

    IMPORTANT:
    All score calculation lives inside
    result_calculator.py.

    This prevents route-level score calculation
    from drifting away from the official result.
    """

    if session.status == "completed":
        return session

    try:

        # ----------------------------------------------------
        # Calculate and persist official interview result
        # ----------------------------------------------------

        calculate_interview_result(
            db=db,
            session=session,
        )

        # ----------------------------------------------------
        # Mark interview completed
        # ----------------------------------------------------

        session.status = "completed"

        session.completed_at = (
            datetime.now(timezone.utc)
        )

        # ----------------------------------------------------
        # Mark onboarding as completed
        # ----------------------------------------------------

        profile = (
            db.query(Profile)
            .filter(Profile.id == session.profile_id)
            .first()
        )

        if profile:
            profile.onboarding_completed = True

            user = (
                db.query(User)
                .filter(User.id == profile.user_id)
                .first()
            )

            if user:
                user.onboarding_completed = True

        db.commit()
        db.refresh(session)

        return session

    except Exception:
        db.rollback()
        raise


# ============================================================
# START INTERVIEW
# ============================================================


@router.post("/start")
def start_interview(
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):
    """
    Create a new interview session and
    generate the first question.
    """

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    # --------------------------------------------------------
    # Prevent multiple active interviews
    # --------------------------------------------------------

    active_session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.profile_id
            == profile.id,

            InterviewSession.status
            == "active",
        )
        .first()
    )

    if active_session:

        raise HTTPException(
            status_code=409,
            detail=(
                "An interview is already "
                "in progress"
            ),
        )

    # --------------------------------------------------------
    # Create interview
    # --------------------------------------------------------

    try:

        session, question = (
            create_interview_session(
                db=db,
                profile_id=profile.id,
            )
        )

    except ValueError as exc:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Failed to start interview",
        )

    return {
        "message": (
            "Interview started successfully"
        ),

        "session": {
            "id": str(session.id),

            "status": session.status,

            "room_name": (
                session.room_name
            ),

            "current_question_number": (
                session.current_question_number
            ),

            "total_questions": (
                session.total_questions
            ),

            "current_category": (
                session.current_category
            ),
        },

        "question": serialize_question(
            question
        ),
    }


# ============================================================
# CURRENT QUESTION
# ============================================================


@router.get(
    "/{session_id}/current-question"
)
def get_current_question(
    session_id: uuid.UUID,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    session = get_owned_session(
        db=db,
        session_id=session_id,
        profile_id=profile.id,
    )

    if session.status == "completed":

        raise HTTPException(
            status_code=400,
            detail=(
                "Interview has already completed"
            ),
        )

    question = (
        db.query(InterviewQuestion)
        .filter(
            InterviewQuestion.session_id
            == session.id,

            InterviewQuestion.question_number
            == session.current_question_number,
        )
        .first()
    )

    if not question:

        raise HTTPException(
            status_code=404,
            detail="Current question not found",
        )

    return {
        "session_id": str(session.id),

        "status": session.status,

        "question": serialize_question(
            question
        ),
    }


# ============================================================
# SUBMIT ANSWER
# ============================================================


@router.post(
    "/{session_id}/answer"
)
def submit_answer(
    session_id: uuid.UUID,
    request: InterviewAnswerRequest,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):
    """
    Submit candidate answer.

    Flow:

    1. Validate user/profile
    2. Validate interview ownership
    3. Validate active session
    4. Validate question
    5. Prevent duplicate answer
    6. Evaluate using AI
    7. Save answer
    8. Mark question answered
    9. Check Q6 decision
    10. Check Q10 completion
    11. Generate next question
    12. Return result
    """

    # --------------------------------------------------------
    # 1. Get profile
    # --------------------------------------------------------

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    # --------------------------------------------------------
    # 2. Get owned session
    # --------------------------------------------------------

    session = get_owned_session(
        db=db,
        session_id=session_id,
        profile_id=profile.id,
    )

    # --------------------------------------------------------
    # 3. Validate session
    # --------------------------------------------------------

    if session.status != "active":

        raise HTTPException(
            status_code=400,
            detail=(
                "Interview session is not active"
            ),
        )

    # --------------------------------------------------------
    # 4. Validate question ID
    # --------------------------------------------------------

    question_id = request.question_id

    question = (
        db.query(InterviewQuestion)
        .filter(
            InterviewQuestion.id == question_id,

            InterviewQuestion.session_id
            == session.id,

            InterviewQuestion.question_number
            == session.current_question_number,
        )
        .first()
    )

    if not question:

        raise HTTPException(
            status_code=404,
            detail=(
                "Current interview question "
                "not found or does not belong "
                "to this session"
            ),
        )

    # --------------------------------------------------------
    # 5. Validate transcript
    # --------------------------------------------------------

    transcript = (
        request.transcript or ""
    ).strip()

    if not transcript:

        raise HTTPException(
            status_code=400,
            detail=(
                "Answer transcript cannot be empty"
            ),
        )

    # --------------------------------------------------------
    # 6. Prevent duplicate answer
    # --------------------------------------------------------

    existing_answer = (
        db.query(InterviewAnswer)
        .filter(
            InterviewAnswer.question_id
            == question.id
        )
        .first()
    )

    if existing_answer:

        raise HTTPException(
            status_code=409,
            detail=(
                "This question has already "
                "been answered"
            ),
        )

    # --------------------------------------------------------
    # 7. AI evaluation
    # --------------------------------------------------------

    try:

        evaluation = evaluate_answer(
            db=db,
            session=session,
            question=question,
            transcript=transcript,
            response_duration_seconds=(
                request.response_duration_seconds
            ),
        )

    except ValueError as exc:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except AnswerEvaluationError as exc:

        db.rollback()

        raise HTTPException(
            status_code=502,
            detail=(
                "AI answer evaluation failed. "
                "Please try again."
            ),
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to evaluate interview answer"
            ),
        )

    # --------------------------------------------------------
    # 8. Create InterviewAnswer
    # --------------------------------------------------------

    try:

        answer = InterviewAnswer(

            question_id=question.id,

            session_id=session.id,

            transcript=transcript,

            response_duration_seconds=(
                request.response_duration_seconds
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
                evaluation["depth_score"]
            ),

            relevance_score=float(
                evaluation["relevance_score"]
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

            strengths=(
                evaluation.get(
                    "strengths",
                    [],
                )
            ),

            weaknesses=(
                evaluation.get(
                    "weaknesses",
                    [],
                )
            ),

            missing_concepts=(
                evaluation.get(
                    "missing_concepts",
                    [],
                )
            ),

            integrity_penalty=0.0,
        )

        db.add(answer)

        # ----------------------------------------------------
        # Mark question answered
        # ----------------------------------------------------

        question.answered_at = (
            datetime.now(timezone.utc)
        )

        # ----------------------------------------------------
        # Update answer counters
        # ----------------------------------------------------

        if (
            float(evaluation["score"])
            >= 70
        ):

            session.strong_answer_count += 1

        else:

            session.weak_answer_count += 1

        # ----------------------------------------------------
        # Flush before decision logic
        # ----------------------------------------------------

        db.flush()

        db.refresh(answer)

        db.refresh(question)

        db.refresh(session)

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to save interview answer"
            ),
        )

    # --------------------------------------------------------
    # Current question number
    # --------------------------------------------------------

    current_question_number = (
        question.question_number
    )

    # ========================================================
    # CASE 1
    # FIRST 6 QUESTIONS COMPLETED
    # ========================================================

    if (
        current_question_number
        == INITIAL_EVALUATION_LIMIT
    ):

        try:

            initial_score = (
                calculate_initial_score(
                    db=db,
                    session=session,
                )
            )

            passed = (
                should_complete_after_six(
                    db=db,
                    session=session,
                )
            )

        except Exception:

            db.rollback()

            raise HTTPException(
                status_code=500,
                detail=(
                    "Failed to calculate "
                    "initial interview evaluation"
                ),
            )

        # ----------------------------------------------------
        # Candidate passed after first 6
        # ----------------------------------------------------

        if passed:

            try:

                session = complete_interview(
                    db=db,
                    session=session,
                )

            except ValueError as exc:

                db.rollback()

                raise HTTPException(
                    status_code=400,
                    detail=str(exc),
                )

            except Exception:

                db.rollback()

                raise HTTPException(
                    status_code=500,
                    detail=(
                        "Failed to finalize interview"
                    ),
                )

            return {
                "message": (
                    "Interview completed successfully"
                ),

                "interview_completed": True,

                "reason": (
                    "passed_initial_evaluation"
                ),

                "session": {
                    "id": str(session.id),

                    "status": session.status,

                    "current_question_number": (
                        session.current_question_number
                    ),

                    "total_questions": (
                        session.total_questions
                    ),

                    "current_category": (
                        session.current_category
                    ),
                },

                "evaluation": (
                    serialize_evaluation(
                        answer
                    )
                ),

                "result": {
                    "initial_score": (
                        initial_score
                    ),

                    "passed": True,

                    "next_action": (
                        "completed"
                    ),

                    "overall_score": (
                        session.overall_score
                    ),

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

                    "integrity_score": (
                        session.integrity_score
                    ),

                    "cheating_penalty": (
                        session.cheating_penalty
                    ),

                    "warning_count": (
                        session.warning_count
                    ),
                },
            }

    # ========================================================
    # CASE 2
    # MAXIMUM 10 QUESTIONS
    # ========================================================

    if (
        current_question_number
        >= MAX_QUESTIONS
    ):

        try:

            db.commit()

            db.refresh(answer)

            db.refresh(session)

            session = complete_interview(
                db=db,
                session=session,
            )

        except ValueError as exc:

            db.rollback()

            raise HTTPException(
                status_code=400,
                detail=str(exc),
            )

        except Exception:

            db.rollback()

            raise HTTPException(
                status_code=500,
                detail=(
                    "Failed to finalize interview"
                ),
            )

        return {
            "message": (
                "Maximum interview questions reached"
            ),

            "interview_completed": True,

            "session": {
                "id": str(session.id),

                "status": session.status,

                "current_question_number": (
                    session.current_question_number
                ),

                "total_questions": (
                    session.total_questions
                ),

                "current_category": (
                    session.current_category
                ),
            },

            "evaluation": (
                serialize_evaluation(
                    answer
                )
            ),

            "result": {
                "passed": None,

                "next_action": (
                    "completed"
                ),

                "overall_score": (
                    session.overall_score
                ),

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

                "integrity_score": (
                    session.integrity_score
                ),

                "cheating_penalty": (
                    session.cheating_penalty
                ),

                "warning_count": (
                    session.warning_count
                ),
            },
        }

    # ========================================================
    # CASE 3
    # SAVE ANSWER
    # ========================================================

    try:

        db.commit()

        db.refresh(answer)

        db.refresh(session)

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to save interview answer"
            ),
        )

    # ========================================================
    # CASE 4
    # GENERATE NEXT QUESTION
    # ========================================================

    try:

        next_question = (
            generate_next_question(
                db=db,
                session=session,
            )
        )

    except ValueError as exc:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Answer saved but failed to "
                "generate the next question"
            ),
        )

    # --------------------------------------------------------
    # Final persistence
    # --------------------------------------------------------

    try:

        db.commit()

        db.refresh(session)

        db.refresh(next_question)

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to finalize next question"
            ),
        )

    # --------------------------------------------------------
    # Return
    # --------------------------------------------------------

    return {
        "message": (
            "Answer evaluated successfully"
        ),

        "interview_completed": False,

        "session": {
            "id": str(session.id),

            "status": session.status,

            "current_question_number": (
                session.current_question_number
            ),

            "total_questions": (
                session.total_questions
            ),

            "current_category": (
                session.current_category
            ),
        },

        "evaluation": (
            serialize_evaluation(
                answer
            )
        ),

        "next_question": (
            serialize_question(
                next_question
            )
        ),
    }


# ============================================================
# NEXT QUESTION — MANUAL
# ============================================================


@router.post(
    "/{session_id}/next-question"
)
def next_question(
    session_id: uuid.UUID,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    session = get_owned_session(
        db=db,
        session_id=session_id,
        profile_id=profile.id,
    )

    if session.status != "active":

        raise HTTPException(
            status_code=400,
            detail=(
                "Interview session is not active"
            ),
        )

    if (
        session.current_question_number
        >= MAX_QUESTIONS
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Maximum interview questions "
                "already reached"
            ),
        )

    current_question = (
        db.query(InterviewQuestion)
        .filter(
            InterviewQuestion.session_id
            == session.id,

            InterviewQuestion.question_number
            == session.current_question_number,
        )
        .first()
    )

    if not current_question:

        raise HTTPException(
            status_code=404,
            detail="Current question not found",
        )

    if not current_question.answer:

        raise HTTPException(
            status_code=400,
            detail=(
                "Current question must be "
                "answered before generating "
                "the next question"
            ),
        )

    try:

        question = generate_next_question(
            db=db,
            session=session,
        )

    except ValueError as exc:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to generate next question"
            ),
        )

    return {
        "session_id": str(session.id),

        "status": session.status,

        "question": serialize_question(
            question
        ),
    }


# ============================================================
# RECORD INTEGRITY EVENT
# ============================================================


@router.post(
    "/{session_id}/integrity-event"
)
def record_integrity_event(
    session_id: uuid.UUID,
    payload: IntegrityEventRequest,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    session = get_owned_session(
        db=db,
        session_id=session_id,
        profile_id=profile.id,
    )

    if session.status == "completed":

        raise HTTPException(
            status_code=400,
            detail=(
                "Cannot record integrity events "
                "for a completed interview"
            ),
        )

    try:

        result = process_integrity_event(
            db=db,
            session=session,
            event_type=payload.event_type,
            description=payload.description,
            duration_seconds=(
                payload.duration_seconds
            ),
            metadata=payload.metadata,
        )

    except ValueError as exc:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to process integrity event"
            ),
        )

    return {
        "message": result.get(
            "message",
            "Integrity event processed successfully.",
        ),

        "accepted": result.get(
            "accepted",
            False,
        ),

        "duplicate": result.get(
            "duplicate",
            False,
        ),

        "action": result.get(
            "action",
            "continue",
        ),

        "event": {
            "event_type": result.get(
                "event_type"
            ),

            "severity": result.get(
                "severity",
                "low",
            ),

            "warning_issued": result.get(
                "warning_issued",
                False,
            ),

            "penalty": result.get(
                "penalty",
                0.0,
            ),
        },

        "integrity": {
            "warning_count": result.get(
                "warning_count",
                0,
            ),

            "cheating_penalty": result.get(
                "total_penalty",
                0.0,
            ),

            "integrity_score": result.get(
                "integrity_score",
                100.0,
            ),
        },

        "termination_reason": result.get(
            "termination_reason"
        ),
    }


# ============================================================
# COMPLETE INTERVIEW MANUALLY
# ============================================================


@router.post(
    "/{session_id}/complete"
)
def manually_complete_interview(
    session_id: uuid.UUID,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    session = get_owned_session(
        db=db,
        session_id=session_id,
        profile_id=profile.id,
    )

    # --------------------------------------------------------
    # Already completed
    # --------------------------------------------------------

    if session.status == "completed":

        return {
            "message": (
                "Interview already completed"
            ),

            "result": {
                "session_id": str(
                    session.id
                ),

                "status": session.status,

                "overall_score": (
                    session.overall_score
                ),
            },
        }

    # --------------------------------------------------------
    # Verify every answered question
    # --------------------------------------------------------

    answered_count = sum(
        1
        for question in session.questions
        if question.answer is not None
    )

    if answered_count < INITIAL_EVALUATION_LIMIT:

        raise HTTPException(
            status_code=400,
            detail=(
                "Interview cannot be completed "
                "before the initial evaluation "
                "is finished"
            ),
        )

    try:

        session = complete_interview(
            db=db,
            session=session,
        )

    except ValueError as exc:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to complete interview"
            ),
        )

    return {
        "message": (
            "Interview completed successfully"
        ),

        "result": {
            "session_id": str(
                session.id
            ),

            "status": session.status,

            "total_questions": (
                session.total_questions
            ),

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

            "integrity_score": (
                session.integrity_score
            ),

            "cheating_penalty": (
                session.cheating_penalty
            ),

            "overall_score": (
                session.overall_score
            ),

            "warning_count": (
                session.warning_count
            ),
        },
    }


# ============================================================
# FINAL RESULT
# ============================================================


@router.get(
    "/{session_id}/result"
)
def get_interview_result(
    session_id: uuid.UUID,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    session = get_owned_session(
        db=db,
        session_id=session_id,
        profile_id=profile.id,
    )

    if session.status != "completed":

        raise HTTPException(
            status_code=400,
            detail=(
                "Interview has not been "
                "completed yet"
            ),
        )

    questions = []

    for question in session.questions:

        answer = question.answer

        questions.append({

            "question_id": str(
                question.id
            ),

            "question_number": (
                question.question_number
            ),

            "category": question.category,

            "difficulty": (
                question.difficulty
            ),

            "question_text": (
                question.question_text
            ),

            "skill": question.skill,

            "project": question.project,

            "expected_concepts": (
                question.expected_concepts
                or []
            ),

            "generation_reason": (
                question.generation_reason
            ),

            # -----------------------------------------
            # ANSWER
            # -----------------------------------------

            "answer": (
                answer.transcript
                if answer
                else None
            ),

            "response_duration_seconds": (
                answer.response_duration_seconds
                if answer
                else None
            ),

            "answered_at": (
                getattr(
                    answer,
                    "answered_at",
                    None,
                )
                if answer
                else None
            ),

            # -----------------------------------------
            # SCORES
            # -----------------------------------------

            "score": (
                answer.score
                if answer
                else None
            ),

            "correctness_score": (
                answer.correctness_score
                if answer
                else None
            ),

            "conceptual_clarity_score": (
                answer.conceptual_clarity_score
                if answer
                else None
            ),

            "depth_score": (
                answer.depth_score
                if answer
                else None
            ),

            "relevance_score": (
                answer.relevance_score
                if answer
                else None
            ),

            "communication_score": (
                answer.communication_score
                if answer
                else None
            ),

            "is_correct": (
                answer.is_correct
                if answer
                else None
            ),

            # -----------------------------------------
            # AI FEEDBACK
            # -----------------------------------------

            "evaluation": (
                answer.evaluation
                if answer
                else None
            ),

            "strengths": (
                answer.strengths or []
                if answer
                else []
            ),

            "weaknesses": (
                answer.weaknesses or []
                if answer
                else []
            ),

            "missing_concepts": (
                answer.missing_concepts or []
                if answer
                else []
            ),

            # -----------------------------------------
            # INTEGRITY
            # -----------------------------------------

            "integrity_penalty": (
                answer.integrity_penalty
                if answer
                else 0.0
            ),
        })

    # ========================================================
    # INTEGRITY EVENTS
    # ========================================================

    integrity_events = []

    for event in session.integrity_events:

        integrity_events.append({

            "id": str(event.id),

            "event_type": (
                event.event_type
            ),

            "severity": event.severity,

            "description": (
                event.description
            ),

            "duration_seconds": (
                event.duration_seconds
            ),

            "warning_issued": (
                event.warning_issued
            ),

            "penalty": (
                event.penalty
            ),

            "metadata": (
                event.metadata_json
            ),

            "created_at": (
                event.created_at
            ),
        })

    # ========================================================
    # RESPONSE
    # ========================================================

    return {

        "session_id": str(
            session.id
        ),

        "status": session.status,

        "total_questions": (
            session.total_questions
        ),

        "scores": {

            "technical": (
                session.technical_score
            ),

            "communication": (
                session.communication_score
            ),

            "behavioral": (
                session.behavioral_score
            ),

            "problem_solving": (
                session.problem_solving_score
            ),

            "integrity": (
                session.integrity_score
            ),

            "overall": (
                session.overall_score
            ),
        },

        "integrity": {

            "warning_count": (
                session.warning_count
            ),

            "cheating_penalty": (
                session.cheating_penalty
            ),
        },

        "questions": questions,

        "integrity_events": (
            integrity_events
        ),

        "started_at": (
            session.started_at
        ),

        "completed_at": (
            session.completed_at
        ),
    }


# ============================================================
# INTERVIEW HISTORY
# ============================================================


@router.get(
    "/history/all"
)
def get_interview_history(
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):

    profile = get_user_profile(
        db=db,
        user_id=user_id,
    )

    sessions = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.profile_id
            == profile.id
        )
        .order_by(
            InterviewSession.created_at.desc()
        )
        .all()
    )

    history = []

    for session in sessions:

        history.append({

            "session_id": str(
                session.id
            ),

            "status": session.status,

            "total_questions": (
                session.total_questions
            ),

            "overall_score": (
                session.overall_score
            ),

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

            "integrity_score": (
                session.integrity_score
            ),

            "warning_count": (
                session.warning_count
            ),

            "cheating_penalty": (
                session.cheating_penalty
            ),

            "started_at": (
                session.started_at
            ),

            "completed_at": (
                session.completed_at
            ),

            "created_at": (
                session.created_at
            ),
        })

    return {
        "count": len(history),
        "history": history,
    }


# ============================================================
# SPEECH TO TEXT
# ============================================================


@router.post(
    "/transcribe"
)
async def transcribe_interview_audio(
    audio: UploadFile = File(...),

    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
):
    """
    Convert interview audio into text
    using Groq Whisper.
    """

    # --------------------------------------------------------
    # Validate upload
    # --------------------------------------------------------

    if not audio:

        raise HTTPException(
            status_code=400,
            detail="Audio file is required",
        )

    allowed_types = {
        "audio/m4a",
        "audio/mp4",
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/webm",
        "audio/ogg",
        "audio/flac",
    }

    content_type = (
        audio.content_type
        or ""
    ).lower().strip()

    if content_type not in allowed_types:

        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported audio type: "
                f"{content_type or 'unknown'}"
            ),
        )

    # --------------------------------------------------------
    # Determine extension
    # --------------------------------------------------------

    suffix = ".m4a"

    if audio.filename:

        _, extension = os.path.splitext(
            audio.filename
        )

        extension = (
            extension.lower()
            if extension
            else ""
        )

        allowed_extensions = {
            ".m4a",
            ".mp4",
            ".mp3",
            ".mpeg",
            ".wav",
            ".webm",
            ".ogg",
            ".flac",
        }

        if extension in allowed_extensions:

            suffix = extension

    temp_path = None

    try:

        # ----------------------------------------------------
        # Save upload to temporary file
        # ----------------------------------------------------

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=suffix,
        ) as temp_file:

            temp_path = temp_file.name

            while True:

                chunk = await audio.read(
                    1024 * 1024
                )

                if not chunk:
                    break

                temp_file.write(
                    chunk
                )

        # ----------------------------------------------------
        # Transcribe
        # ----------------------------------------------------

        transcript = transcribe_audio(
            file_path=temp_path,
        )

        transcript = (
            transcript or ""
        ).strip()

        if not transcript:

            raise TranscriptionError(
                "No speech detected in audio"
            )

        return {
            "success": True,
            "transcript": transcript,
        }

    except TranscriptionError as exc:

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        )

    except Exception:

        raise HTTPException(
            status_code=500,
            detail=(
                "Failed to process audio"
            ),
        )

    finally:

        # ----------------------------------------------------
        # Always delete temporary file
        # ----------------------------------------------------

        if (
            temp_path
            and os.path.exists(temp_path)
        ):

            try:

                os.remove(
                    temp_path
                )

            except OSError:
                pass

        try:

            await audio.close()

        except Exception:
            pass
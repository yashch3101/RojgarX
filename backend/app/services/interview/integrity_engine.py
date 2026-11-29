from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.models.interview import (
    IntegrityEvent,
    InterviewSession,
)


# ============================================================
# PRODUCTION INTEGRITY POLICY
# ============================================================

ALLOWED_INTEGRITY_EVENTS = {
    # Device / application
    "APP_BACKGROUND",
    "WINDOW_FOCUS_LOST",

    # Camera
    "CAMERA_DISABLED",
    "CAMERA_PERMISSION_LOST",
    "CAMERA_ERROR",
    "CAMERA_RESTORED",
    "CAMERA_FACING_CHANGED",

    # Microphone / recording
    "MIC_DISABLED",
    "MIC_PERMISSION_LOST",
    "RECORDING_INTERRUPTED",

    # Face detection
    "FACE_NOT_DETECTED",
    "FACE_REAPPEARED",
    "MULTIPLE_FACES",
    "FACE_SWITCHED",
}


# ============================================================
# THRESHOLDS
# ============================================================

MAX_WARNINGS = 3

EVENT_COOLDOWN_SECONDS = 10

FACE_MISSING_IGNORE_SECONDS = 3
FACE_MISSING_WARNING_SECONDS = 8

APP_BACKGROUND_IGNORE_SECONDS = 3
APP_BACKGROUND_WARNING_SECONDS = 10
APP_BACKGROUND_HIGH_SECONDS = 30

FOCUS_LOST_IGNORE_SECONDS = 2
FOCUS_LOST_WARNING_SECONDS = 5

CAMERA_ERROR_IGNORE_SECONDS = 3

# Repeated suspicious events within this window
REPEATED_VIOLATION_WINDOW_SECONDS = 60

# After this many suspicious events, escalation occurs
MAX_REPEATED_SUSPICIOUS_EVENTS = 3


# ============================================================
# BASE SEVERITY
# ============================================================

BASE_SEVERITY = {
    "APP_BACKGROUND": "medium",
    "WINDOW_FOCUS_LOST": "medium",

    "CAMERA_DISABLED": "high",
    "CAMERA_PERMISSION_LOST": "high",
    "CAMERA_ERROR": "medium",
    "CAMERA_RESTORED": "low",
    "CAMERA_FACING_CHANGED": "high",

    "MIC_DISABLED": "medium",
    "MIC_PERMISSION_LOST": "medium",
    "RECORDING_INTERRUPTED": "low",

    "FACE_NOT_DETECTED": "medium",
    "FACE_REAPPEARED": "low",
    "MULTIPLE_FACES": "high",
    "FACE_SWITCHED": "high",
}


# ============================================================
# BASE PENALTIES
# ============================================================

BASE_PENALTY = {
    "APP_BACKGROUND": 2,
    "WINDOW_FOCUS_LOST": 2,

    "CAMERA_DISABLED": 5,
    "CAMERA_PERMISSION_LOST": 5,
    "CAMERA_ERROR": 2,
    "CAMERA_RESTORED": 0,
    "CAMERA_FACING_CHANGED": 5,

    "MIC_DISABLED": 0,
    "MIC_PERMISSION_LOST": 0,
    "RECORDING_INTERRUPTED": 0,

    "FACE_NOT_DETECTED": 2,
    "FACE_REAPPEARED": 0,
    "MULTIPLE_FACES": 5,
    "FACE_SWITCHED": 5,
}


# ============================================================
# EVENT CLASSIFICATION
# ============================================================

NON_PENALTY_EVENTS = {
    "CAMERA_RESTORED",
    "FACE_REAPPEARED",
    "RECORDING_INTERRUPTED",
    "MIC_DISABLED",
    "MIC_PERMISSION_LOST",
}


# ============================================================
# HELPERS
# ============================================================

def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _duration(value: float | None) -> float:
    if value is None:
        return 0.0

    try:
        return max(0.0, float(value))
    except (TypeError, ValueError):
        return 0.0


def _is_duplicate_recent_event(
    db: Session,
    session_id,
    event_type: str,
    metadata: dict[str, Any] | None = None,
) -> bool:

    # APP_BACKGROUND has two intentional phases:
    # background_started and background_completed.
    # They must never be treated as duplicates of each other.
    metadata = metadata or {}

    if (
        event_type == "APP_BACKGROUND"
        and metadata.get("phase") in {
            "background_started",
            "background_completed",
        }
    ):
        return False

    cutoff = _utcnow() - timedelta(
        seconds=EVENT_COOLDOWN_SECONDS
    )

    recent = (
        db.query(IntegrityEvent)
        .filter(
            IntegrityEvent.session_id == session_id,
            IntegrityEvent.event_type == event_type,
            IntegrityEvent.created_at >= cutoff,
        )
        .first()
    )

    return recent is not None


def _recent_suspicious_event_count(
    db: Session,
    session_id,
) -> int:

    from datetime import timedelta

    cutoff = _utcnow() - timedelta(
        seconds=REPEATED_VIOLATION_WINDOW_SECONDS
    )

    suspicious_events = (
        db.query(IntegrityEvent)
        .filter(
            IntegrityEvent.session_id == session_id,
            IntegrityEvent.created_at >= cutoff,
            IntegrityEvent.warning_issued.is_(True),
        )
        .count()
    )

    return suspicious_events


# ============================================================
# DETERMINE SEVERITY
# ============================================================

def _determine_severity(
    event_type: str,
    duration_seconds: float,
    metadata: dict[str, Any],
) -> str:

    # --------------------------------------------------------
    # App background
    # --------------------------------------------------------

    if event_type == "APP_BACKGROUND":

        phase = metadata.get("phase")

        # Leaving the app is only an observation.
        # We wait for the return event to know the duration.
        if phase == "background_started":
            return "low"

        # Returned after a very short accidental switch.
        if duration_seconds < APP_BACKGROUND_IGNORE_SECONDS:
            return "low"

        # Suspicious short switch: 3-10 seconds.
        if duration_seconds < APP_BACKGROUND_WARNING_SECONDS:
            return "medium"

        # Significant absence: 10-30 seconds.
        if duration_seconds < APP_BACKGROUND_HIGH_SECONDS:
            return "high"

        # More than 30 seconds outside the interview.
        return "critical"

    # --------------------------------------------------------
    # Temporary focus loss
    # --------------------------------------------------------

    if event_type == "WINDOW_FOCUS_LOST":

        if duration_seconds < FOCUS_LOST_IGNORE_SECONDS:
            return "low"

        if duration_seconds < FOCUS_LOST_WARNING_SECONDS:
            return "medium"

        return "high"

    # --------------------------------------------------------
    # Face missing
    # --------------------------------------------------------

    if event_type == "FACE_NOT_DETECTED":

        if duration_seconds < FACE_MISSING_IGNORE_SECONDS:
            return "low"

        if duration_seconds < FACE_MISSING_WARNING_SECONDS:
            return "medium"

        return "high"

    # --------------------------------------------------------
    # Camera error
    # --------------------------------------------------------

    if event_type == "CAMERA_ERROR":

        if duration_seconds < CAMERA_ERROR_IGNORE_SECONDS:
            return "low"

        return "medium"

    # --------------------------------------------------------
    # Multiple faces
    # --------------------------------------------------------

    if event_type == "MULTIPLE_FACES":

        face_count = metadata.get("face_count", 0)

        try:
            face_count = int(face_count)
        except (TypeError, ValueError):
            face_count = 0

        if face_count >= 3:
            return "high"

        return "high"

    # --------------------------------------------------------
    # Face switched
    # --------------------------------------------------------

    if event_type == "FACE_SWITCHED":

        confidence = metadata.get(
            "confidence",
            0,
        )

        try:
            confidence = float(confidence)
        except (TypeError, ValueError):
            confidence = 0.0

        # Do NOT treat low-confidence detection as critical.
        if confidence < 0.80:
            return "medium"

        return "high"

    # --------------------------------------------------------
    # Default
    # --------------------------------------------------------

    return BASE_SEVERITY.get(
        event_type,
        "low",
    )


# ============================================================
# DETERMINE PENALTY
# ============================================================

def _determine_penalty(
    event_type: str,
    severity: str,
    duration_seconds: float,
    metadata: dict[str, Any] | None = None,
) -> float:

    metadata = metadata or {}

    # Explicitly non-penalty events.
    if event_type in NON_PENALTY_EVENTS:
        return 0.0

    # APP_BACKGROUND is reported twice:
    # 1. background_started -> observation only
    # 2. background_completed -> duration-based decision
    if event_type == "APP_BACKGROUND":

        phase = metadata.get("phase")

        if phase == "background_started":
            return 0.0

        if duration_seconds < APP_BACKGROUND_IGNORE_SECONDS:
            return 0.0

        # 3-10 seconds -> medium warning + penalty.
        if duration_seconds < APP_BACKGROUND_WARNING_SECONDS:
            return float(
                BASE_PENALTY.get(
                    event_type,
                    0.0,
                )
            )

        # 10+ seconds -> high/critical base penalty.
        return float(
            BASE_PENALTY.get(
                event_type,
                0.0,
            )
        )

    if event_type == "WINDOW_FOCUS_LOST":
        if duration_seconds < FOCUS_LOST_WARNING_SECONDS:
            return 0.0

    if event_type == "FACE_NOT_DETECTED":
        if duration_seconds < FACE_MISSING_WARNING_SECONDS:
            return 0.0

    if event_type == "CAMERA_ERROR":
        if duration_seconds < CAMERA_ERROR_IGNORE_SECONDS:
            return 0.0

    # High and medium events use their configured base penalty.
    if severity in {"medium", "high", "critical"}:
        return float(
            BASE_PENALTY.get(
                event_type,
                0.0,
            )
        )

    return 0.0


# ============================================================
# PROCESS INTEGRITY EVENT
# ============================================================

def process_integrity_event(
    db: Session,
    session: InterviewSession,
    *,
    event_type: str,
    severity: str | None = None,
    description: str | None = None,
    duration_seconds: float | None = None,
    metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:

    metadata = metadata or {}

    duration = _duration(
        duration_seconds
    )

    # --------------------------------------------------------
    # Validate event
    # --------------------------------------------------------

    if event_type not in ALLOWED_INTEGRITY_EVENTS:

        raise ValueError(
            f"Unsupported integrity event: {event_type}"
        )

    # --------------------------------------------------------
    # Do not process events after interview termination
    # --------------------------------------------------------

    if session.status == "completed":

        return {
            "accepted": False,
            "duplicate": False,
            "warning_issued": False,
            "warning_count": session.warning_count,
            "penalty": 0.0,
            "total_penalty": session.cheating_penalty,
            "integrity_score": session.integrity_score
            if session.integrity_score is not None
            else max(
                0.0,
                100.0 - session.cheating_penalty,
            ),
            "action": "continue",
            "event_type": event_type,
            "severity": "low",
            "message": "Interview is already completed.",
        }

    # --------------------------------------------------------
    # Duplicate protection
    # --------------------------------------------------------

    if _is_duplicate_recent_event(
        db,
        session.id,
        event_type,
        metadata,
    ):

        return {
            "accepted": False,
            "duplicate": True,
            "warning_issued": False,
            "warning_count": session.warning_count,
            "penalty": 0.0,
            "total_penalty": session.cheating_penalty,
            "integrity_score": max(
                0.0,
                100.0 - session.cheating_penalty,
            ),
            "action": "continue",
            "event_type": event_type,
            "severity": "low",
            "message": "Duplicate integrity event ignored.",
        }

    # --------------------------------------------------------
    # Determine severity
    # --------------------------------------------------------

    calculated_severity = _determine_severity(
        event_type,
        duration,
        metadata,
    )

    # Client supplied severity is NEVER authoritative.
    final_severity = calculated_severity

    # --------------------------------------------------------
    # Determine penalty
    # --------------------------------------------------------

    penalty = _determine_penalty(
        event_type,
        final_severity,
        duration,
        metadata,
    )

    # --------------------------------------------------------
    # Create event
    # --------------------------------------------------------

    event = IntegrityEvent(
        session_id=session.id,
        event_type=event_type,
        severity=final_severity,
        description=description,
        duration_seconds=duration
        if duration_seconds is not None
        else None,
        warning_issued=False,
        penalty=penalty,
        metadata_json=metadata,
        integrity_status="clean",
    )

    db.add(event)

    # --------------------------------------------------------
    # Warning decision
    # --------------------------------------------------------

    warning_issued = False

    if (
        final_severity in {"medium", "high"}
        and penalty > 0
    ):
        warning_issued = True

    # --------------------------------------------------------
    # Update session penalty
    # --------------------------------------------------------

    if penalty > 0:
        session.cheating_penalty += penalty

    # --------------------------------------------------------
    # Warning count
    # --------------------------------------------------------

    if warning_issued:
        session.warning_count += 1
        event.warning_issued = True

    # --------------------------------------------------------
    # Integrity score
    # --------------------------------------------------------

    session.integrity_score = max(
        0.0,
        100.0 - session.cheating_penalty,
    )

    # --------------------------------------------------------
    # Repeated violation escalation
    # --------------------------------------------------------

    recent_warning_count = (
        _recent_suspicious_event_count(
            db,
            session.id,
        )
    )

    action = "continue"

    termination_reason = None

    # Critical events are terminal integrity violations.
    if final_severity == "critical":
        action = "terminate"
        termination_reason = (
            "Interview terminated due to a critical "
            "integrity violation."
        )

    # Critical repeated pattern:
    # Three or more warnings in a short period.
    if (
        session.warning_count >= MAX_WARNINGS
        or recent_warning_count >= MAX_REPEATED_SUSPICIOUS_EVENTS
    ):

        action = "terminate"

        termination_reason = (
            "Interview terminated due to repeated "
            "integrity violations."
        )

    # --------------------------------------------------------
    # Special handling for severe face violations
    # --------------------------------------------------------

    if event_type == "FACE_SWITCHED":

        confidence = metadata.get(
            "confidence",
            0,
        )

        try:
            confidence = float(confidence)
        except (TypeError, ValueError):
            confidence = 0.0

        # High-confidence face switching is serious,
        # but still requires escalation rather than
        # immediately terminating the candidate.
        if confidence >= 0.90:

            if session.warning_count >= 2:

                action = "terminate"

                termination_reason = (
                    "Interview terminated after "
                    "repeated confirmed face switching."
                )

    # --------------------------------------------------------
    # Persist termination state
    # --------------------------------------------------------

    if action == "terminate":

        session.status = "completed"

        event.integrity_status = "terminated"

        event.termination_reason = (
            termination_reason
            or "Integrity policy violation."
        )

    elif warning_issued:

        event.integrity_status = "warning"

    else:

        event.integrity_status = "clean"

    # --------------------------------------------------------
    # Commit transaction
    # --------------------------------------------------------

    db.commit()

    db.refresh(session)
    db.refresh(event)

    # --------------------------------------------------------
    # User-facing message
    # --------------------------------------------------------

    if action == "terminate":

        message = (
            "The interview has been terminated "
            "because of repeated integrity violations."
        )

    elif warning_issued:

        message = (
            f"Integrity warning {session.warning_count} "
            f"of {MAX_WARNINGS}. Please remain focused "
            "on the interview."
        )

    else:

        message = (
            "Integrity event recorded."
        )

    return {
        "accepted": True,
        "duplicate": False,
        "warning_issued": warning_issued,
        "warning_count": session.warning_count,
        "penalty": penalty,
        "total_penalty": session.cheating_penalty,
        "integrity_score": session.integrity_score,
        "action": action,
        "event_type": event_type,
        "severity": final_severity,
        "message": message,
        "termination_reason": termination_reason,
    }
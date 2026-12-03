from datetime import datetime
from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.notification import Notification
from app.models.scheduled_interview import ScheduledInterview

router = APIRouter(prefix="/scheduled-interviews", tags=["Scheduled Interviews"])


class HRScheduleInterviewRequest(BaseModel):
    candidate_email: str = Field(..., min_length=4)
    company_name: str = Field(..., min_length=1, max_length=160)
    role_title: str = Field(..., min_length=1, max_length=160)
    location: str = Field(default="Remote / India", max_length=160)
    scheduled_date: str = Field(..., min_length=3, max_length=64)
    scheduled_time: str = Field(..., min_length=3, max_length=64)
    round_type: str = Field(default="Technical", max_length=64)
    duration_mins: int = Field(default=45, ge=10, le=240)
    interviewer_name: str = Field(..., min_length=1, max_length=120)
    interviewer_role: str = Field(default="HR & Tech Panel", max_length=120)
    meeting_url: str = Field(..., min_length=8, max_length=500)
    notes: Optional[str] = None
    send_as_invite: bool = True  # True -> "Invites" tab, False -> direct "Upcoming"


class HRUpdateInterviewRequest(BaseModel):
    tab_status: Optional[str] = None  # "Upcoming" | "Completed" | "Cancelled"
    scheduled_date: Optional[str] = None
    scheduled_time: Optional[str] = None
    meeting_url: Optional[str] = None
    score_out_of_five: Optional[float] = Field(default=None, ge=0, le=5)
    notes: Optional[str] = None


def _serialize_interview(row: ScheduledInterview, candidate_email: str = "", candidate_name: str = ""):
    status_palette = {
        "Confirmed": ("#10B981", "rgba(16, 185, 129, 0.15)"),
        "Scheduled": ("#F59E0B", "rgba(245, 158, 11, 0.15)"),
        "Invite": ("#A855F7", "rgba(168, 85, 247, 0.15)"),
        "Completed": ("#10B981", "rgba(16, 185, 129, 0.15)"),
        "Cancelled": ("#EF4444", "rgba(239, 68, 68, 0.15)"),
    }
    color, bg = status_palette.get(row.badge_status, ("#3B82F6", "rgba(59, 130, 246, 0.15)"))
    now = datetime.utcnow()
    is_current_month = row.created_at.month == now.month and row.created_at.year == now.year

    return {
        "id": str(row.id),
        "tab": row.tab_status,
        "company": row.company_name,
        "role": row.role_title,
        "location": row.location,
        "logo": row.company_logo
        or f"https://ui-avatars.com/api/?name={row.company_name[:2].upper()}&background=0E1629&color=FF6B00&bold=true",
        "status": row.badge_status,
        "statusColor": color,
        "statusBg": bg,
        "date": row.scheduled_date,
        "time": row.scheduled_time,
        "isCurrentMonth": is_current_month,
        "round": row.round_type,
        "duration": f"{row.duration_mins} mins",
        "interviewer": row.interviewer_name,
        "interviewerRole": row.interviewer_role,
        "interviewerPic": row.interviewer_pic
        or f"https://ui-avatars.com/api/?name={row.interviewer_name[:2].upper()}&background=1E293B&color=fff",
        "meetingUrl": row.meeting_url,
        "scoreOutOfFive": row.score_out_of_five,
        "notes": row.notes or "",
        "candidateEmail": candidate_email,
        "candidateName": candidate_name,
    }


def _push_notification(db: Session, user_id: UUID, title: str, message: str):
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        notif_type="interview",
        is_read=False,
    )
    db.add(notif)


# 1. Candidate: Get own interviews
@router.get("/my")
def get_my_scheduled_interviews(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ScheduledInterview)
        .filter(ScheduledInterview.candidate_user_id == UUID(user_id))
        .order_by(ScheduledInterview.created_at.desc())
        .all()
    )
    return {"items": [_serialize_interview(r) for r in rows]}


# 2. Candidate: Accept an Interview Invite -> Moves to Upcoming
@router.post("/{interview_id}/accept")
def accept_interview_invite(
    interview_id: str,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    row = (
        db.query(ScheduledInterview)
        .filter(
            ScheduledInterview.id == UUID(interview_id),
            ScheduledInterview.candidate_user_id == UUID(user_id),
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Interview invite not found.")

    row.tab_status = "Upcoming"
    row.badge_status = "Confirmed"
    db.commit()
    db.refresh(row)
    return {"item": _serialize_interview(row)}


# 3. Candidate: Decline / Cancel Interview
@router.post("/{interview_id}/cancel")
def cancel_my_interview(
    interview_id: str,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    row = (
        db.query(ScheduledInterview)
        .filter(
            ScheduledInterview.id == UUID(interview_id),
            ScheduledInterview.candidate_user_id == UUID(user_id),
        )
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Interview not found.")

    row.tab_status = "Cancelled"
    row.badge_status = "Cancelled"
    db.commit()
    db.refresh(row)
    return {"item": _serialize_interview(row)}


# 4. HR Portal: Schedule new interview for a candidate & notify them
@router.post("/hr/schedule")
def hr_schedule_interview(
    payload: HRScheduleInterviewRequest,
    hr_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    candidate = db.query(User).filter(User.email == payload.candidate_email.strip().lower()).first()
    if not candidate:
        raise HTTPException(
            status_code=404,
            detail=f"No candidate registered with email '{payload.candidate_email}'.",
        )

    tab_val = "Invites" if payload.send_as_invite else "Upcoming"
    badge_val = "Invite" if payload.send_as_invite else "Scheduled"

    row = ScheduledInterview(
        candidate_user_id=candidate.id,
        hr_user_id=UUID(hr_id),
        company_name=payload.company_name.strip(),
        role_title=payload.role_title.strip(),
        location=payload.location.strip(),
        tab_status=tab_val,
        badge_status=badge_val,
        scheduled_date=payload.scheduled_date.strip(),
        scheduled_time=payload.scheduled_time.strip(),
        round_type=payload.round_type.strip(),
        duration_mins=payload.duration_mins,
        interviewer_name=payload.interviewer_name.strip(),
        interviewer_role=payload.interviewer_role.strip(),
        meeting_url=payload.meeting_url.strip(),
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(row)

    action_label = "Interview Invite" if payload.send_as_invite else "Interview Scheduled"
    _push_notification(
        db,
        candidate.id,
        title=f"{action_label}: {payload.company_name} ({payload.role_title})",
        message=(
            f"{payload.round_type} round scheduled on {payload.scheduled_date} at {payload.scheduled_time}. "
            "Open Interviews tab to view Google Meet details (Laptop required to join)."
        ),
    )

    db.commit()
    db.refresh(row)
    prof = db.query(Profile).filter(Profile.user_id == candidate.id).first()
    return {
        "item": _serialize_interview(
            row,
            candidate_email=candidate.email,
            candidate_name=prof.full_name if prof and prof.full_name else candidate.email,
        )
    }


# 5. HR Portal: List all interviews scheduled by HR
@router.get("/hr/list")
def hr_list_interviews(
    hr_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ScheduledInterview)
        .order_by(ScheduledInterview.created_at.desc())
        .all()
    )
    items = []
    for r in rows:
        cand = db.query(User).filter(User.id == r.candidate_user_id).first()
        prof = db.query(Profile).filter(Profile.user_id == r.candidate_user_id).first()
        items.append(
            _serialize_interview(
                r,
                candidate_email=cand.email if cand else "",
                candidate_name=prof.full_name if prof and prof.full_name else (cand.email if cand else "Candidate"),
            )
        )
    return {"items": items}


# 6. HR Portal: Mark Completed (with rating), Reschedule, or Cancel
@router.patch("/hr/{interview_id}")
def hr_update_interview(
    interview_id: str,
    payload: HRUpdateInterviewRequest,
    hr_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    row = db.query(ScheduledInterview).filter(ScheduledInterview.id == UUID(interview_id)).first()
    if not row:
        raise HTTPException(status_code=404, detail="Scheduled interview not found.")

    if payload.scheduled_date:
        row.scheduled_date = payload.scheduled_date.strip()
    if payload.scheduled_time:
        row.scheduled_time = payload.scheduled_time.strip()
    if payload.meeting_url:
        row.meeting_url = payload.meeting_url.strip()
    if payload.notes is not None:
        row.notes = payload.notes.strip()
    if payload.score_out_of_five is not None:
        row.score_out_of_five = payload.score_out_of_five

    if payload.tab_status in ("Upcoming", "Completed", "Cancelled", "Invites"):
        row.tab_status = payload.tab_status
        if payload.tab_status == "Completed":
            row.badge_status = "Completed"
        elif payload.tab_status == "Cancelled":
            row.badge_status = "Cancelled"
        elif payload.tab_status == "Upcoming":
            row.badge_status = "Confirmed"

    _push_notification(
        db,
        row.candidate_user_id,
        title=f"Interview Updated: {row.company_name} ({row.role_title})",
        message=f"Status: {row.badge_status} • {row.scheduled_date} at {row.scheduled_time}. Check Interviews tab.",
    )

    db.commit()
    db.refresh(row)
    return {"item": _serialize_interview(row)}
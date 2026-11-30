import re
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import ProfileSkill
from app.models.job import Job
from app.models.freelance import FreelanceProject, FreelanceProposal
from app.models.degree import DegreeProgram, DegreeEnrollment
from app.models.notification import Notification

router = APIRouter(prefix="/hr", tags=["HR & Recruiter Portal"])


def _require_hr_or_recruiter(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> User:
    user = db.query(User).filter(User.id == UUID(user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if getattr(user, "role", "student") not in ("hr", "recruiter", "admin"):
        raise HTTPException(
            status_code=403,
            detail="Access denied: HR or Recruiter role required",
        )
    return user


def _notify_user(
    db: Session,
    target_user_id: UUID,
    title: str,
    message: str,
    notif_type: str,
):
    notif = Notification(
        user_id=target_user_id,
        title=title,
        message=message,
        notif_type=notif_type,
        is_read=False,
    )
    db.add(notif)


# =========================================================
# 1. DASHBOARD OVERVIEW STATS
# =========================================================
@router.get("/dashboard")
def get_hr_dashboard(
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    total_students = db.query(User).filter(User.role == "student").count()
    active_jobs = db.query(Job).filter(Job.is_active.is_(True)).count()
    open_projects = db.query(FreelanceProject).filter(FreelanceProject.status == "open").count()
    pending_proposals = db.query(FreelanceProposal).filter(FreelanceProposal.status == "submitted").count()
    active_degrees = db.query(DegreeProgram).filter(DegreeProgram.is_active.is_(True)).count()
    degree_leads = db.query(DegreeEnrollment).count()

    return {
        "role": current_staff.role,
        "email": current_staff.email,
        "stats": {
            "total_students": total_students,
            "active_jobs": active_jobs,
            "open_freelance_projects": open_projects,
            "pending_proposals": pending_proposals,
            "active_degrees": active_degrees,
            "degree_enrollments": degree_leads,
        },
    }


# =========================================================
# 2. STUDENT TALENT DIRECTORY (FOR HR & RECRUITER)
# =========================================================
@router.get("/students")
def list_students(
    search: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    query = (
        db.query(User, Profile)
        .outerjoin(Profile, Profile.user_id == User.id)
        .filter(User.role == "student")
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            User.email.ilike(term)
            | Profile.full_name.ilike(term)
            | Profile.headline.ilike(term)
            | Profile.location.ilike(term)
        )

    total = query.count()
    rows = query.order_by(User.created_at.desc()).offset(offset).limit(limit).all()

    profile_ids = [p.id for _, p in rows if p is not None]
    skills_by_profile: dict[UUID, list[str]] = {}

    if profile_ids:
        skills_rows = (
            db.query(ProfileSkill)
            .filter(ProfileSkill.profile_id.in_(profile_ids))
            .all()
        )
        for s in skills_rows:
            if s.skill:
                skills_by_profile.setdefault(s.profile_id, []).append(s.skill)

    items = []
    for u, p in rows:
        student_skills = skills_by_profile.get(p.id, []) if p else []
        if skill and skill.strip():
            if not any(skill.strip().lower() in sk.lower() for sk in student_skills):
                continue

        items.append({
            "id": str(u.id),
            "email": u.email,
            "is_email_verified": u.is_email_verified,
            "onboarding_completed": u.onboarding_completed,
            "full_name": p.full_name if p else None,
            "phone": p.phone if p else None,
            "headline": p.headline if p else None,
            "location": p.location if p else None,
            "profile_photo_url": p.profile_photo_url if p else None,
            "github_url": p.github_url if p else None,
            "linkedin_url": p.linkedin_url if p else None,
            "portfolio_url": p.portfolio_url if p else None,
            "skills": student_skills,
            "joined_at": u.created_at.isoformat() if u.created_at else None,
        })

    return {"items": items, "total": total}


# =========================================================
# 3. JOBS POSTING & MANAGEMENT
# =========================================================
class HRJobCreatePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    company_name: str = Field(..., min_length=2, max_length=255)
    company_logo_url: Optional[str] = None
    description: str = Field(..., min_length=5)
    location: Optional[str] = None
    work_mode: str = Field(default="remote")  # remote | hybrid | onsite
    employment_type: str = Field(default="full_time")  # full_time | part_time | internship | contract
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "INR"
    required_skills: List[str] = Field(default_factory=list)
    experience_min: Optional[int] = 0
    experience_max: Optional[int] = None
    application_url: str = Field(default="https://rojgarx.app/apply")


@router.get("/jobs")
def list_hr_jobs(
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    return {
        "items": [
            {
                "id": str(j.id),
                "title": j.title,
                "company_name": j.company_name,
                "company_logo_url": j.company_logo_url,
                "description": j.description,
                "location": j.location,
                "work_mode": j.work_mode,
                "employment_type": j.employment_type,
                "salary_min": j.salary_min,
                "salary_max": j.salary_max,
                "salary_currency": j.salary_currency,
                "required_skills": j.required_skills or [],
                "experience_min": j.experience_min,
                "experience_max": j.experience_max,
                "application_url": j.application_url,
                "source": j.source,
                "is_active": j.is_active,
                "posted_at": j.posted_at.isoformat() if j.posted_at else None,
            }
            for j in jobs
        ]
    }


@router.post("/jobs", status_code=201)
def create_hr_job(
    payload: HRJobCreatePayload,
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    job = Job(
        title=payload.title.strip(),
        company_name=payload.company_name.strip(),
        company_logo_url=payload.company_logo_url,
        description=payload.description.strip(),
        location=payload.location,
        work_mode=payload.work_mode,
        employment_type=payload.employment_type,
        salary_min=payload.salary_min,
        salary_max=payload.salary_max,
        salary_currency=payload.salary_currency,
        required_skills=payload.required_skills,
        experience_min=payload.experience_min,
        experience_max=payload.experience_max,
        application_url=payload.application_url.strip(),
        source=current_staff.role,
        is_active=True,
    )
    db.add(job)
    db.flush()

    student_ids = [
        uid for (uid,) in db.query(User.id).filter(User.role == "student").all()
    ]
    for student_id in student_ids:
        _notify_user(
            db=db,
            target_user_id=student_id,
            title=f"New Job: {job.title}",
            message=f"{job.company_name} posted a {job.work_mode.replace('_', ' ')} opening ({job.location or 'India'}). Check it out in RojgarX!",
            notif_type="job_match",
        )

    db.commit()
    db.refresh(job)
    return {
        "id": str(job.id),
        "title": job.title,
        "is_active": job.is_active,
        "notified_students": len(student_ids),
    }


@router.patch("/jobs/{job_id}/toggle")
def toggle_hr_job(
    job_id: UUID,
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.is_active = not job.is_active
    db.commit()
    return {"id": str(job.id), "is_active": job.is_active}


class HRFreelanceProjectCreatePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    client_name: str = Field(default="Verified Client", max_length=120)
    skills: List[str] = Field(default_factory=list)
    pricing_type: str = Field(default="Fixed Price")  # Fixed Price | Hourly
    work_mode: str = Field(default="Remote")          # Remote | Part Time | On-site
    rate_label: str = Field(default="₹15,000 fixed")
    budget_label: str = Field(default="₹15k - ₹25k")
    budget_min: int = 0
    budget_max: int = 0
    est_time_label: str = Field(default="Est. 7 - 14 days")
    is_featured: bool = False


@router.get("/freelance-projects")
def list_hr_freelance_projects(
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    projects = db.query(FreelanceProject).order_by(FreelanceProject.created_at.desc()).all()
    return {
        "items": [
            {
                "id": str(p.id),
                "title": p.title,
                "client_name": p.client_name,
                "pricing_type": p.pricing_type,
                "work_mode": p.work_mode,
                "rate_label": p.rate_label,
                "budget_label": p.budget_label,
                "est_time_label": p.est_time_label,
                "status": p.status,
                "skills": p.skills or [],
            }
            for p in projects
        ]
    }


@router.post("/freelance-projects", status_code=201)
def create_hr_freelance_project(
    payload: HRFreelanceProjectCreatePayload,
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    nums = [
        int(n.replace(",", ""))
        for n in re.findall(r"\d[\d,]*", payload.budget_label or "")
    ]
    parsed_min = (
        payload.budget_min
        if payload.budget_min > 0
        else (nums[0] if len(nums) >= 1 else 0)
    )
    parsed_max = (
        payload.budget_max
        if payload.budget_max > 0
        else (nums[1] if len(nums) >= 2 else parsed_min)
    )

    proj = FreelanceProject(
        owner_id=current_staff.id,
        title=payload.title.strip(),
        description=(payload.description or payload.title).strip(),
        client_name=(payload.client_name or "Verified Client").strip(),
        skills=payload.skills,
        pricing_type=payload.pricing_type,
        work_mode=payload.work_mode,
        rate_label=(payload.rate_label or "Negotiable").strip(),
        budget_label=(payload.budget_label or "Flexible").strip(),
        budget_min=parsed_min,
        budget_max=parsed_max,
        est_time_label=(payload.est_time_label or "Est. 7 - 14 days").strip(),
        is_featured=payload.is_featured,
        status="open",
    )
    db.add(proj)
    db.commit()
    db.refresh(proj)
    return {"id": str(proj.id), "title": proj.title, "status": proj.status}


# =========================================================
# 4. FREELANCE PROPOSALS REVIEW & STATUS UPDATE
# =========================================================
class ProposalStatusPayload(BaseModel):
    status: str  # submitted | shortlisted | accepted | rejected


@router.get("/freelance-proposals")
def list_freelance_proposals(
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(FreelanceProposal, FreelanceProject, User, Profile)
        .join(FreelanceProject, FreelanceProposal.project_id == FreelanceProject.id)
        .outerjoin(User, FreelanceProposal.freelancer_id == User.id)
        .outerjoin(Profile, Profile.user_id == User.id)
        .order_by(FreelanceProposal.created_at.desc())
        .all()
    )

    profile_ids = [p.id for _, _, _, p in rows if p is not None]
    skills_by_profile: dict[UUID, list[str]] = {}
    if profile_ids:
        for s in db.query(ProfileSkill).filter(ProfileSkill.profile_id.in_(profile_ids)).all():
            if s.skill:
                skills_by_profile.setdefault(s.profile_id, []).append(s.skill)

    return {
        "items": [
            {
                "id": str(prop.id),
                "project_id": str(proj.id),
                "project_title": proj.title,
                "project_status": proj.status,
                "freelancer_id": str(u.id) if u else None,
                "freelancer_name": (p.full_name if p and p.full_name else (u.email if u else "Student")),
                "freelancer_email": u.email if u else None,
                "freelancer_phone": p.phone if p else None,
                "freelancer_headline": p.headline if p else None,
                "freelancer_location": p.location if p else None,
                "github_url": p.github_url if p else None,
                "linkedin_url": p.linkedin_url if p else None,
                "portfolio_url": p.portfolio_url if p else None,
                "skills": skills_by_profile.get(p.id, []) if p else [],
                "bid_amount": prop.bid_amount,
                "delivery_days": prop.delivery_days,
                "proposal_note": prop.proposal_note,
                "status": prop.status,
                "deliverable_url": getattr(prop, "deliverable_url", None),
                "deliverable_note": getattr(prop, "deliverable_note", None),
                "upi_id": getattr(prop, "upi_id", None),
                "payout_utr": getattr(prop, "payout_utr", None),
                "created_at": prop.created_at.isoformat() if prop.created_at else None,
            }
            for prop, proj, u, p in rows
        ]
    }


@router.patch("/freelance-proposals/{proposal_id}/status")
def update_proposal_status(
    proposal_id: UUID,
    payload: ProposalStatusPayload,
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    allowed = {"submitted", "shortlisted", "accepted", "rejected"}
    if payload.status not in allowed:
        raise HTTPException(status_code=400, detail="Invalid proposal status")

    prop = db.query(FreelanceProposal).filter(FreelanceProposal.id == proposal_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Proposal not found")

    prop.status = payload.status
    project = db.query(FreelanceProject).filter(FreelanceProject.id == prop.project_id).first()

    if payload.status == "accepted" and project:
        project.status = "in_progress"
        other_props = (
            db.query(FreelanceProposal)
            .filter(
                FreelanceProposal.project_id == project.id,
                FreelanceProposal.id != prop.id,
                FreelanceProposal.status.in_(["submitted", "shortlisted"]),
            )
            .all()
        )
        for other in other_props:
            other.status = "rejected"
            if other.freelancer_id:
                _notify_user(
                    db=db,
                    target_user_id=other.freelancer_id,
                    title="Project Assigned to Another Freelancer",
                    message=f"'{project.title}' has been assigned to another candidate.",
                    notif_type="freelance_proposal",
                )

    if prop.freelancer_id and project:
        _notify_user(
            db=db,
            target_user_id=prop.freelancer_id,
            title=f"Freelance Proposal {payload.status.title()}",
            message=f"Your bid ({prop.bid_amount}) for '{project.title}' is now {payload.status}. Open Freelance tab to start working & deliver.",
            notif_type="freelance_proposal",
        )

    db.commit()
    return {
        "id": str(prop.id),
        "status": prop.status,
        "project_status": project.status if project else None,
    }


class PayoutReleasePayload(BaseModel):
    payout_utr: Optional[str] = None


@router.post("/freelance-proposals/{proposal_id}/complete-payout")
def complete_proposal_payout(
    proposal_id: UUID,
    payload: Optional[PayoutReleasePayload] = None,
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone

    prop = db.query(FreelanceProposal).filter(FreelanceProposal.id == proposal_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Proposal not found")
    if prop.status not in ("accepted", "delivered"):
        raise HTTPException(status_code=400, detail="Only accepted or delivered work can be paid out")

    utr = (payload.payout_utr or "").strip() if payload else ""
    prop.status = "paid"
    prop.payout_utr = utr or None
    prop.paid_at = datetime.now(timezone.utc)

    project = db.query(FreelanceProject).filter(FreelanceProject.id == prop.project_id).first()
    if project:
        project.status = "completed"

    if prop.freelancer_id and project:
        utr_text = f" (Ref/UTR: {utr})" if utr else ""
        _notify_user(
            db=db,
            target_user_id=prop.freelancer_id,
            title="Work Approved & Payout Released!",
            message=f"Your work for '{project.title}' is approved and payout of {prop.bid_amount} has been released{utr_text}.",
            notif_type="freelance_payout",
        )

    db.commit()
    return {
        "id": str(prop.id),
        "status": prop.status,
        "payout_utr": prop.payout_utr,
        "project_status": project.status if project else "completed",
    }


# =========================================================
# 5. DEGREE ENROLLMENTS REVIEW (HR ONLY OR STAFF)
# =========================================================
class EnrollmentStatusPayload(BaseModel):
    status: str  # interested | applied | enrolled | rejected


@router.get("/degree-enrollments")
def list_degree_enrollments(
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(DegreeEnrollment, DegreeProgram, User, Profile)
        .join(DegreeProgram, DegreeEnrollment.degree_id == DegreeProgram.id)
        .join(User, DegreeEnrollment.user_id == User.id)
        .outerjoin(Profile, Profile.user_id == User.id)
        .order_by(DegreeEnrollment.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": str(enr.id),
                "degree_id": str(deg.id),
                "degree_title": deg.title,
                "university": deg.university,
                "student_id": str(u.id),
                "student_name": (p.full_name if p and p.full_name else u.email),
                "student_email": u.email,
                "student_phone": p.phone if p else None,
                "status": enr.status,
                "notes": enr.notes,
                "created_at": enr.created_at.isoformat() if enr.created_at else None,
            }
            for enr, deg, u, p in rows
        ]
    }


@router.patch("/degree-enrollments/{enrollment_id}/status")
def update_degree_enrollment_status(
    enrollment_id: UUID,
    payload: EnrollmentStatusPayload,
    current_staff: User = Depends(_require_hr_or_recruiter),
    db: Session = Depends(get_db),
):
    enr = db.query(DegreeEnrollment).filter(DegreeEnrollment.id == enrollment_id).first()
    if not enr:
        raise HTTPException(status_code=404, detail="Enrollment not found")

    enr.status = payload.status
    deg = db.query(DegreeProgram).filter(DegreeProgram.id == enr.degree_id).first()
    if deg:
        _notify_user(
            db=db,
            target_user_id=enr.user_id,
            title=f"Degree Application {payload.status.title()}",
            message=f"Your enrollment status for {deg.title} ({deg.university}) is now {payload.status}.",
            notif_type="degree_enrollment",
        )

    db.commit()
    return {"id": str(enr.id), "status": enr.status}
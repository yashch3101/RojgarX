import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.job import Job, SavedJob
from app.models.profile import Profile
from app.models.skill import ProfileSkill
from app.core.security import get_current_user_id
from app.schemas.job import (
    JobListResponse,
    JobResponse,
    RecommendedJobListResponse,
    RecommendedJobResponse,
    SaveJobResponse,
)


router = APIRouter(
    prefix="/jobs",
    tags=["Jobs"],
)


def parse_user_id(user_id: str) -> uuid.UUID:
    """
    Convert JWT user ID into UUID safely.
    """
    try:
        return uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identity",
        )


def get_active_jobs_query(db: Session):
    """
    Return only active and non-expired jobs.
    """
    now = datetime.now(timezone.utc)

    return db.query(Job).filter(
        Job.is_active.is_(True),
        (
            (Job.expires_at.is_(None))
            | (Job.expires_at > now)
        ),
    )


def get_saved_job_ids(
    db: Session,
    user_id: uuid.UUID,
) -> set[uuid.UUID]:
    """
    Fetch all jobs saved by the current user.
    """
    saved_rows = (
        db.query(SavedJob.job_id)
        .filter(SavedJob.user_id == user_id)
        .all()
    )

    return {row[0] for row in saved_rows}


def normalize_skill(value: str) -> str:
    """
    Normalize skill names for matching.
    """
    return " ".join(value.lower().strip().split())


def calculate_match(
    user_skills: set[str],
    required_skills: list[str] | None,
) -> tuple[float, list[str], list[str]]:
    """
    Calculate transparent skill-based matching.

    Returns:
        match percentage,
        matched skills,
        missing skills
    """
    required = [
        normalize_skill(skill)
        for skill in (required_skills or [])
        if isinstance(skill, str) and skill.strip()
    ]

    # No skill requirement means no artificial 100% match.
    if not required:
        return 0.0, [], []

    matched_skills = [
        skill for skill in required
        if skill in user_skills
    ]

    missing_skills = [
        skill for skill in required
        if skill not in user_skills
    ]

    percentage = round(
        (len(matched_skills) / len(required)) * 100,
        2,
    )

    return percentage, matched_skills, missing_skills


@router.get(
    "",
    response_model=JobListResponse,
)
def get_jobs(
    search: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
    ),
    category: str = Query(
        default="all",
        pattern="^(all|remote|onsite|on-site|hybrid)$",
    ),
    employment_type: str | None = Query(
        default=None,
        pattern="^(full_time|part_time|internship|contract)$",
    ),
    min_salary: int | None = Query(
        default=None,
        ge=0,
    ),
    max_experience: int | None = Query(
        default=None,
        ge=0,
    ),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    """
    Get active jobs with search, category filters and pagination.
    """
    query = get_active_jobs_query(db)

    if min_salary is not None:
        query = query.filter(
            ((Job.salary_max.isnot(None)) & (Job.salary_max >= min_salary))
            | ((Job.salary_min.isnot(None)) & (Job.salary_min >= min_salary))
        )

    if max_experience is not None:
        query = query.filter(
            (Job.experience_min.is_(None)) | (Job.experience_min <= max_experience)
        )

    if search:
        search_value = f"%{search.strip()}%"

        query = query.filter(
            (
                Job.title.ilike(search_value)
                | Job.company_name.ilike(search_value)
                | Job.location.ilike(search_value)
                | Job.description.ilike(search_value)
            )
        )

    normalized_category = (
        "onsite" if category == "on-site" else category
    )

    if normalized_category != "all":
        query = query.filter(
            Job.work_mode == normalized_category
        )

    if employment_type:
        query = query.filter(
            Job.employment_type == employment_type
        )

    total = query.count()

    jobs = (
        query.order_by(Job.posted_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return JobListResponse(
        items=jobs,
        total=total,
        page=page,
        limit=limit,
        has_next=(page * limit) < total,
    )


@router.get(
    "/recommended",
    response_model=RecommendedJobListResponse,
)
def get_recommended_jobs(
    search: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
    ),
    category: str = Query(
        default="all",
        pattern="^(all|remote|onsite|on-site|hybrid)$",
    ),
    employment_type: str | None = Query(
        default=None,
        pattern="^(full_time|part_time|internship|contract)$",
    ),
    min_salary: int | None = Query(
        default=None,
        ge=0,
    ),
    max_experience: int | None = Query(
        default=None,
        ge=0,
    ),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Get jobs ranked according to the user's profile skills.
    """
    current_user_id = parse_user_id(user_id)

    profile = (
        db.query(Profile)
        .filter(Profile.user_id == current_user_id)
        .first()
    )

    if not profile:
        user_skills = set()
    else:
        profile_skills = (
            db.query(ProfileSkill.skill)
            .filter(ProfileSkill.profile_id == profile.id)
            .all()
        )

        user_skills = {
            normalize_skill(row[0])
            for row in profile_skills
            if row[0]
        }

    query = get_active_jobs_query(db)

    if employment_type:
        query = query.filter(Job.employment_type == employment_type)

    if min_salary is not None:
        query = query.filter(
            ((Job.salary_max.isnot(None)) & (Job.salary_max >= min_salary))
            | ((Job.salary_min.isnot(None)) & (Job.salary_min >= min_salary))
        )

    if max_experience is not None:
        query = query.filter(
            (Job.experience_min.is_(None)) | (Job.experience_min <= max_experience)
        )

    if search:
        search_value = f"%{search.strip()}%"

        query = query.filter(
            (
                Job.title.ilike(search_value)
                | Job.company_name.ilike(search_value)
                | Job.location.ilike(search_value)
                | Job.description.ilike(search_value)
            )
        )

    normalized_category = (
        "onsite" if category == "on-site" else category
    )

    if normalized_category != "all":
        query = query.filter(
            Job.work_mode == normalized_category
        )

    jobs = query.order_by(Job.posted_at.desc()).all()

    saved_job_ids = get_saved_job_ids(
        db=db,
        user_id=current_user_id,
    )

    recommended_items = []

    for job in jobs:
        (
            match_percentage,
            matched_skills,
            missing_skills,
        ) = calculate_match(
            user_skills=user_skills,
            required_skills=job.required_skills,
        )

        recommended_items.append(
            RecommendedJobResponse(
                **{
                    column.name: getattr(job, column.name)
                    for column in Job.__table__.columns
                },
                match_percentage=match_percentage,
                matched_skills=matched_skills,
                missing_skills=missing_skills,
                is_saved=job.id in saved_job_ids,
            )
        )

    # Highest matching jobs appear first.
    recommended_items.sort(
        key=lambda item: (
            item.match_percentage,
            item.posted_at,
        ),
        reverse=True,
    )

    total = len(recommended_items)

    start = (page - 1) * limit
    end = start + limit

    paginated_items = recommended_items[start:end]

    return RecommendedJobListResponse(
        items=paginated_items,
        total=total,
        page=page,
        limit=limit,
        has_next=end < total,
    )


@router.get(
    "/{job_id}",
    response_model=JobResponse,
)
def get_job_details(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    """
    Get details of one active job.
    """
    job = (
        get_active_jobs_query(db)
        .filter(Job.id == job_id)
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found",
        )

    return job


@router.post(
    "/{job_id}/save",
    response_model=SaveJobResponse,
)
def save_job(
    job_id: uuid.UUID,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Save a job for the authenticated user.
    """
    current_user_id = parse_user_id(user_id)

    job = (
        get_active_jobs_query(db)
        .filter(Job.id == job_id)
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found",
        )

    existing_saved_job = (
        db.query(SavedJob)
        .filter(
            SavedJob.user_id == current_user_id,
            SavedJob.job_id == job_id,
        )
        .first()
    )

    if existing_saved_job:
        return SaveJobResponse(
            message="Job is already saved",
            job_id=job_id,
            is_saved=True,
        )

    saved_job = SavedJob(
        user_id=current_user_id,
        job_id=job_id,
    )

    db.add(saved_job)
    db.commit()

    return SaveJobResponse(
        message="Job saved successfully",
        job_id=job_id,
        is_saved=True,
    )


@router.delete(
    "/{job_id}/save",
    response_model=SaveJobResponse,
)
def unsave_job(
    job_id: uuid.UUID,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Remove a saved job.
    """
    current_user_id = parse_user_id(user_id)

    saved_job = (
        db.query(SavedJob)
        .filter(
            SavedJob.user_id == current_user_id,
            SavedJob.job_id == job_id,
        )
        .first()
    )

    if not saved_job:
        return SaveJobResponse(
            message="Job was not saved",
            job_id=job_id,
            is_saved=False,
        )

    db.delete(saved_job)
    db.commit()

    return SaveJobResponse(
        message="Job removed from saved jobs",
        job_id=job_id,
        is_saved=False,
    )


@router.get(
    "/saved/list",
    response_model=JobListResponse,
)
def get_saved_jobs(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Get the authenticated user's saved jobs.
    """
    current_user_id = parse_user_id(user_id)

    query = (
        db.query(Job)
        .join(SavedJob, SavedJob.job_id == Job.id)
        .filter(
            SavedJob.user_id == current_user_id,
            Job.is_active.is_(True),
        )
        .order_by(SavedJob.created_at.desc())
    )

    total = query.count()

    jobs = (
        query.offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return JobListResponse(
        items=jobs,
        total=total,
        page=page,
        limit=limit,
        has_next=(page * limit) < total,
    )
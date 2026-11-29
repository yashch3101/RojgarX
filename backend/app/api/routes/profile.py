import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.resume import Resume
from app.models.profile import Profile
from app.models.skill import ProfileSkill
from app.models.project import Project
from app.models.experience import Experience
from app.models.education import Education
from app.models.achievement import Achievement
from app.models.certification import Certification
from app.services.profile_extractor import extract_profile_from_resume
from app.schemas.social import SocialLinksUpdate
from app.services.profile_persistence import (
    save_resume_profile,
    update_social_links
)
from app.services.profile_merger import sync_all_profile_sources


router = APIRouter(
    prefix="/profile",
    tags=["Profile"],
)


@router.post("/extract-from-resume")
def extract_profile(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):

    # =========================================================
    # 1. Get latest processed resume
    # =========================================================

    resume = (
        db.query(Resume)
        .filter(
            Resume.user_id == user_id,
            Resume.processing_status == "processed",
        )
        .order_by(Resume.created_at.desc())
        .first()
    )

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="No processed resume found",
        )

    # =========================================================
    # 2. Check extracted text
    # =========================================================

    if not resume.extracted_text:
        raise HTTPException(
            status_code=400,
            detail="Resume text has not been extracted",
        )

    # =========================================================
    # 3. Extract structured profile
    # =========================================================

    extracted_profile = extract_profile_from_resume(
        resume.extracted_text
    )

    # =========================================================
    # 4. Persist complete profile
    # =========================================================

    profile = save_resume_profile(
        db=db,
        user_id=user_id,
        extracted_profile=extracted_profile,
    )

    # =========================================================
    # 5. Response
    # =========================================================

    return {
        "message": "Profile extracted and saved successfully",

        "profile": {
            "id": str(profile.id),
            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone,
            "headline": profile.headline,
            "summary": profile.summary,
            "location": profile.location,
            "profile_photo_url": profile.profile_photo_url,
            "onboarding_completed": profile.onboarding_completed,
        },
    }


@router.patch("/social-links")
def update_profile_social_links(
    data: SocialLinksUpdate,
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):

    profile = update_social_links(
        db=db,
        user_id=user_id,
        github_url=data.github_url,
        linkedin_url=data.linkedin_url,
        portfolio_url=data.portfolio_url,
    )

    return {
        "message": "Social links updated successfully",
        "profile": {
            "id": str(profile.id),
            "github_url": profile.github_url,
            "linkedin_url": profile.linkedin_url,
            "portfolio_url": profile.portfolio_url,
        },
    }


@router.post("/sync")
def sync_profile(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    """
    Sync all available profile sources
    into the canonical RojgarX profile.
    """

    # --------------------------------------------------
    # 1. Get canonical profile
    # --------------------------------------------------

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

    # --------------------------------------------------
    # 2. Merge all sources
    # --------------------------------------------------

    try:

        profile = sync_all_profile_sources(
            db=db,
            profile_id=profile.id,
        )

    except ValueError as e:

        raise HTTPException(
            status_code=404,
            detail=str(e),
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Profile synchronization failed: {str(e)}",
        )

@router.get("/me")
def get_my_profile(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(Profile)
        .filter(Profile.user_id == user_id)
        .first()
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Profile not found",
        )

    # --------------------------------------------------
    # Skills
    # --------------------------------------------------

    skills = (
        db.query(ProfileSkill)
        .filter(ProfileSkill.profile_id == profile.id)
        .all()
    )

    # --------------------------------------------------
    # Projects
    # --------------------------------------------------

    projects = (
        db.query(Project)
        .filter(Project.profile_id == profile.id)
        .all()
    )

    # --------------------------------------------------
    # Experiences
    # --------------------------------------------------

    experiences = (
        db.query(Experience)
        .filter(Experience.profile_id == profile.id)
        .all()
    )

    # --------------------------------------------------
    # Education
    # --------------------------------------------------

    education = (
        db.query(Education)
        .filter(Education.profile_id == profile.id)
        .all()
    )

    # --------------------------------------------------
    # Achievements
    # --------------------------------------------------

    achievements = (
        db.query(Achievement)
        .filter(Achievement.profile_id == profile.id)
        .all()
    )

    # --------------------------------------------------
    # Certifications
    # --------------------------------------------------

    certifications = (
        db.query(Certification)
        .filter(Certification.profile_id == profile.id)
        .all()
    )

    return {
        "message": "Profile fetched successfully",

        "profile": {
            "id": str(profile.id),
            "user_id": str(profile.user_id),

            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone,

            "headline": profile.headline,
            "summary": profile.summary,
            "location": profile.location,

            "profile_photo_url": profile.profile_photo_url,

            "github_url": profile.github_url,
            "linkedin_url": profile.linkedin_url,
            "portfolio_url": profile.portfolio_url,

            "onboarding_completed": profile.onboarding_completed,

            # -----------------------------
            # Skills
            # -----------------------------

            "skills": [
                {
                    "id": str(skill.id),
                    "skill": skill.skill,
                    "category": skill.category,
                    "source": skill.source,
                }
                for skill in skills
            ],

            # -----------------------------
            # Projects
            # -----------------------------

            "projects": [
                {
                    "id": str(project.id),
                    "name": project.name,
                    "description": project.description,
                    "technologies": project.technologies,
                    "project_url": project.project_url,
                    "github_url": project.github_url,
                    "source": project.source,
                }
                for project in projects
            ],

            # -----------------------------
            # Experience
            # -----------------------------

            "experiences": [
                {
                    "id": str(experience.id),
                    "company_name": experience.company_name,
                    "job_title": experience.job_title,
                    "location": experience.location,
                    "start_date": (
                        str(experience.start_date)
                        if experience.start_date
                        else None
                    ),
                    "end_date": (
                        str(experience.end_date)
                        if experience.end_date
                        else None
                    ),
                    "is_current": experience.is_current,
                    "description": experience.description,
                    "source": experience.source,
                }
                for experience in experiences
            ],

            # -----------------------------
            # Education
            # -----------------------------

            "education": [
                {
                    "id": str(item.id),
                    "institution_name": item.institution_name,
                    "degree": item.degree,
                    "field_of_study": item.field_of_study,
                    "start_date": (
                        str(item.start_date)
                        if item.start_date
                        else None
                    ),
                    "end_date": (
                        str(item.end_date)
                        if item.end_date
                        else None
                    ),
                    "grade": item.grade,
                    "source": item.source,
                }
                for item in education
            ],

            # -----------------------------
            # Achievements
            # -----------------------------

            "achievements": [
                {
                    "id": str(item.id),
                    "title": item.title,
                    "description": item.description,
                    "organization": item.organization,
                    "date": (
                        str(item.date)
                        if item.date
                        else None
                    ),
                    "source": item.source,
                }
                for item in achievements
            ],

            # -----------------------------
            # Certifications
            # -----------------------------

            "certifications": [
                {
                    "id": str(item.id),
                    "name": item.name,
                    "issuing_organization": item.issuing_organization,
                    "issue_date": (
                        str(item.issue_date)
                        if item.issue_date
                        else None
                    ),
                    "credential_url": item.credential_url,
                    "source": item.source,
                }
                for item in certifications
            ],
        },
    }
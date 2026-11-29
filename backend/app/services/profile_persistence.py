import re

from pydantic import HttpUrl

from sqlalchemy.orm import Session

from app.models.profile import Profile
from app.models.skill import ProfileSkill
from app.models.project import Project
from app.models.experience import Experience
from app.models.education import Education
from app.models.achievement import Achievement
from app.models.certification import Certification

from app.services.profile_merger import merge_profile_data


def save_resume_profile(
    db: Session,
    user_id,
    extracted_profile,
):
    """
    Save structured resume data into profile and
    related profile tables.

    Resume data is treated as one source.
    Existing non-resume profile data is preserved.
    """

    # --------------------------------------------------
    # 1. Get existing profile
    # --------------------------------------------------

    profile = (
        db.query(Profile)
        .filter(Profile.user_id == user_id)
        .first()
    )

    # --------------------------------------------------
    # 2. Create profile if it doesn't exist
    # --------------------------------------------------

    if not profile:

        profile = Profile(
            user_id=user_id,
            onboarding_completed=False,
        )

        db.add(profile)
        db.flush()

    # --------------------------------------------------
    # 3. Update basic profile information
    # --------------------------------------------------

    if extracted_profile.full_name:
        profile.full_name = extracted_profile.full_name

    if extracted_profile.email:
        profile.email = extracted_profile.email

    if extracted_profile.phone:
        profile.phone = extracted_profile.phone

    if extracted_profile.headline:
        profile.headline = extracted_profile.headline

    if extracted_profile.summary:
        profile.summary = extracted_profile.summary

    if extracted_profile.location:
        profile.location = extracted_profile.location

    # --------------------------------------------------
    # 4. Remove old RESUME sourced structured data
    # --------------------------------------------------

    db.query(ProfileSkill).filter(
        ProfileSkill.profile_id == profile.id,
        ProfileSkill.source == "resume",
    ).delete(synchronize_session=False)

    db.query(Project).filter(
        Project.profile_id == profile.id,
        Project.source == "resume",
    ).delete(synchronize_session=False)

    db.query(Experience).filter(
        Experience.profile_id == profile.id,
        Experience.source == "resume",
    ).delete(synchronize_session=False)

    db.query(Education).filter(
        Education.profile_id == profile.id,
        Education.source == "resume",
    ).delete(synchronize_session=False)

    db.query(Achievement).filter(
        Achievement.profile_id == profile.id,
        Achievement.source == "resume",
    ).delete(synchronize_session=False)

    db.query(Certification).filter(
        Certification.profile_id == profile.id,
        Certification.source == "resume",
    ).delete(synchronize_session=False)

    # --------------------------------------------------
    # 5. Save skills
    # --------------------------------------------------

    for skill_data in extracted_profile.skills:

        if not skill_data.skill:
            continue

        skill = ProfileSkill(
            profile_id=profile.id,
            skill=skill_data.skill,
            category=skill_data.category,
            source="resume",
        )

        db.add(skill)

    # --------------------------------------------------
    # 6. Save projects
    # --------------------------------------------------

    for project_data in extracted_profile.projects:

        if not project_data.name:
            continue

        project = Project(
            profile_id=profile.id,
            name=project_data.name,
            description=project_data.description,
            technologies=project_data.technologies,
            project_url=project_data.project_url,
            github_url=project_data.github_url,
            source="resume",
        )

        db.add(project)

    # --------------------------------------------------
    # 7. Save experiences
    # --------------------------------------------------

    experiences_list = (
        getattr(extracted_profile, "experiences", None)
        or getattr(extracted_profile, "experience", None)
        or []
    )

    for experience_data in experiences_list:

        if not experience_data.company_name:
            continue

        if not experience_data.job_title:
            continue

        experience = Experience(
            profile_id=profile.id,
            company_name=experience_data.company_name,
            job_title=experience_data.job_title,
            location=experience_data.location,
            start_date=experience_data.start_date,
            end_date=experience_data.end_date,
            is_current=experience_data.is_current,
            description=experience_data.description,
            source="resume",
        )

        db.add(experience)

    # --------------------------------------------------
    # 8. Save education
    # --------------------------------------------------

    education_list = getattr(extracted_profile, "education", None) or []

    for education_data in education_list:

        if not education_data.institution_name:
            continue

        education = Education(
            profile_id=profile.id,
            institution_name=education_data.institution_name,
            degree=education_data.degree,
            field_of_study=education_data.field_of_study,
            start_date=education_data.start_date,
            end_date=education_data.end_date,
            grade=education_data.grade,
            source="resume",
        )

        db.add(education)

    # --------------------------------------------------
    # 9. Save achievements
    # --------------------------------------------------

    for achievement_data in extracted_profile.achievements:

        if not achievement_data.title:
            continue

        achievement = Achievement(
            profile_id=profile.id,
            title=achievement_data.title,
            description=achievement_data.description,
            organization=achievement_data.organization,
            date=achievement_data.date,
            source="resume",
        )

        db.add(achievement)

    # --------------------------------------------------
    # 10. Save certifications
    # --------------------------------------------------

    for certification_data in extracted_profile.certifications:

        if not certification_data.name:
            continue

        certification = Certification(
            profile_id=profile.id,
            name=certification_data.name,
            issuing_organization=certification_data.issuing_organization,
            issue_date=certification_data.issue_date,
            credential_url=certification_data.credential_url,
            source="resume",
        )

        db.add(certification)

    # --------------------------------------------------
    # 11. Commit everything
    # --------------------------------------------------

    db.commit()
    db.refresh(profile)

    # --------------------------------------------------
    # 12. Merge all profile sources
    # --------------------------------------------------
    
    merge_profile_data(
        db=db,
        profile_id=profile.id,
        extracted_data=extracted_profile.model_dump(),
        source="resume",
    )

    db.refresh(profile)

    return profile


def update_social_links(
    db: Session,
    user_id,
    github_url=None,
    linkedin_url=None,
    portfolio_url=None,
):

    def normalize_url(value: str | HttpUrl | None) -> str | None:
        if value is None:
            return None

        # Pydantic HttpUrl -> normal Python string
        value = str(value).strip()

        if not value:
            return None

        # Remove accidental Markdown link format:
        # [https://example.com](https://example.com)
        markdown_match = re.fullmatch(
            r"\[([^\]]+)\]\((https?://[^)]+)\)",
            value,
        )

        if markdown_match:
            return markdown_match.group(2).strip()

        return value
    
    profile = (
        db.query(Profile)
        .filter(Profile.user_id == user_id)
        .first()
    )

    if not profile:
        raise ValueError("Profile not found")

    if github_url is not None:
        profile.github_url = normalize_url(github_url)

    if linkedin_url is not None:
        profile.linkedin_url = normalize_url(linkedin_url)

    if portfolio_url is not None:
        profile.portfolio_url = normalize_url(portfolio_url)

    db.commit()
    db.refresh(profile)

    return profile
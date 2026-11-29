from datetime import date, datetime

from sqlalchemy.orm import Session

from app.models.profile import Profile
from app.models.skill import ProfileSkill
from app.models.project import Project
from app.models.experience import Experience
from app.models.education import Education
from app.models.achievement import Achievement
from app.models.certification import Certification
from app.models.github import GitHubProfile, GitHubRepository
from app.models.linkedin import LinkedInProfile
from app.models.portfolio import PortfolioProfile


def _serialize_date(value):

    if value is None:
        return None

    if hasattr(value, "isoformat"):
        return value.isoformat()

    return str(value)


def _normalize_technologies(value):

    if value is None:
        return []

    if isinstance(value, list):

        return [
            str(item).strip()
            for item in value
            if str(item).strip()
        ]

    if isinstance(value, str):

        text = value.strip()

        if not text:
            return []

        # Try JSON list first.
        try:
            import json

            parsed = json.loads(text)

            if isinstance(parsed, list):

                return [
                    str(item).strip()
                    for item in parsed
                    if str(item).strip()
                ]

        except Exception:
            pass

        import re

        return [
            item.strip()
            for item in re.split(
                r"[,;|]",
                text,
            )
            if item.strip()
        ]

    return [str(value).strip()]


def build_candidate_context(
    db: Session,
    profile_id,
) -> dict:

    profile = (
        db.query(Profile)
        .filter(Profile.id == profile_id)
        .first()
    )

    if not profile:
        raise ValueError(
            "Profile not found"
        )

    # --------------------------------------------------
    # Skills
    # --------------------------------------------------

    skills = (
        db.query(ProfileSkill)
        .filter(
            ProfileSkill.profile_id
            == profile_id
        )
        .all()
    )

    skill_data = [
        {
            "name": skill.skill,
            "category": skill.category,
            "source": skill.source,
        }
        for skill in skills
        if skill.skill
    ]

    # --------------------------------------------------
    # Projects
    # --------------------------------------------------

    projects = (
        db.query(Project)
        .filter(
            Project.profile_id
            == profile_id
        )
        .all()
    )

    project_data = []

    for project in projects:

        if not project.name:
            continue

        project_data.append(
            {
                "name": project.name,
                "description": (
                    project.description
                    or ""
                ),
                "technologies": (
                    _normalize_technologies(
                        project.technologies
                    )
                ),
                "project_url": project.project_url,
                "github_url": project.github_url,
                "source": project.source,
            }
        )

    # --------------------------------------------------
    # Experience
    # --------------------------------------------------

    experiences = (
        db.query(Experience)
        .filter(
            Experience.profile_id
            == profile_id
        )
        .all()
    )

    experience_data = [
        {
            "company": item.company_name,
            "job_title": item.job_title,
            "location": item.location,
            "start_date": _serialize_date(
                item.start_date
            ),
            "end_date": _serialize_date(
                item.end_date
            ),
            "is_current": item.is_current,
            "description": item.description,
            "source": item.source,
        }
        for item in experiences
    ]

    # --------------------------------------------------
    # Education
    # --------------------------------------------------

    education = (
        db.query(Education)
        .filter(
            Education.profile_id
            == profile_id
        )
        .all()
    )

    education_data = [
        {
            "institution": item.institution_name,
            "degree": item.degree,
            "field_of_study": item.field_of_study,
            "start_date": _serialize_date(
                item.start_date
            ),
            "end_date": _serialize_date(
                item.end_date
            ),
            "grade": item.grade,
            "source": item.source,
        }
        for item in education
    ]

    # --------------------------------------------------
    # Achievements
    # --------------------------------------------------

    achievements = (
        db.query(Achievement)
        .filter(
            Achievement.profile_id
            == profile_id
        )
        .all()
    )

    achievement_data = [
        {
            "title": item.title,
            "description": item.description,
            "organization": item.organization,
            "date": _serialize_date(
                item.date
            ),
            "source": item.source,
        }
        for item in achievements
    ]

    # --------------------------------------------------
    # Certifications
    # --------------------------------------------------

    certifications = (
        db.query(Certification)
        .filter(
            Certification.profile_id
            == profile_id
        )
        .all()
    )

    certification_data = [
        {
            "name": item.name,
            "issuing_organization": (
                item.issuing_organization
            ),
            "issue_date": _serialize_date(
                item.issue_date
            ),
            "credential_url": item.credential_url,
            "source": item.source,
        }
        for item in certifications
    ]

    # --------------------------------------------------
    # GitHub
    # --------------------------------------------------

    github = (
        db.query(GitHubProfile)
        .filter(
            GitHubProfile.profile_id
            == profile_id
        )
        .first()
    )

    github_data = None

    if github:

        repositories = (
            db.query(GitHubRepository)
            .filter(
                GitHubRepository.github_profile_id
                == github.id
            )
            .all()
        )

        github_data = {
            "username": github.username,
            "name": github.name,
            "bio": github.bio,
            "location": github.location,
            "company": github.company,
            "public_repos": github.public_repos,
            "profile_url": github.profile_url,
            "repositories": [
                {
                    "name": repo.name,
                    "description": repo.description,
                    "language": repo.language,
                    "topics": repo.topics,
                    "stars": repo.stars,
                    "forks": repo.forks,
                    "html_url": repo.html_url,
                    "homepage": repo.homepage,
                }
                for repo in repositories
            ],
        }

    # --------------------------------------------------
    # LinkedIn
    # --------------------------------------------------

    linkedin = (
        db.query(LinkedInProfile)
        .filter(
            LinkedInProfile.profile_id
            == profile_id
        )
        .first()
    )

    linkedin_data = None

    if linkedin:

        linkedin_data = {
            "member_id": (
                linkedin.linkedin_member_id
            ),
            "first_name": linkedin.first_name,
            "last_name": linkedin.last_name,
            "full_name": linkedin.full_name,
            "headline": linkedin.headline,
            "email": linkedin.email,
            "profile_url": linkedin.profile_url,
        }

    # --------------------------------------------------
    # Portfolio
    # --------------------------------------------------

    portfolio = (
        db.query(PortfolioProfile)
        .filter(
            PortfolioProfile.profile_id
            == profile_id
        )
        .first()
    )

    portfolio_data = None

    if portfolio:

        portfolio_data = {
            "portfolio_url": (
                portfolio.portfolio_url
            ),
            "name": portfolio.extracted_name,
            "headline": (
                portfolio.extracted_headline
            ),
            "summary": (
                portfolio.extracted_summary
            ),
            "data": portfolio.extracted_data,
        }

    # --------------------------------------------------
    # Frozen candidate snapshot
    # --------------------------------------------------

    return {
        "profile": {
            "id": str(profile.id),
            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone,
            "headline": profile.headline,
            "summary": profile.summary,
            "location": profile.location,
        },

        "skills": skill_data,

        "projects": project_data,

        "experience": experience_data,

        "education": education_data,

        "achievements": achievement_data,

        "certifications": certification_data,

        "github": github_data,

        "linkedin": linkedin_data,

        "portfolio": portfolio_data,
    }
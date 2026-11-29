from sqlalchemy.orm import Session

from app.models.profile import Profile
from app.models.skill import ProfileSkill
from app.models.project import Project
from app.models.experience import Experience
from app.models.education import Education
from app.models.certification import Certification
from app.models.achievement import Achievement


def normalize(value: str | None) -> str:
    if not value:
        return ""

    return " ".join(
        value.strip().lower().split()
    )


def clean(value):
    if value is None:
        return None

    if isinstance(value, str):
        value = value.strip()

        if not value:
            return None

        return value

    return value


def first_non_empty(*values):
    for value in values:
        value = clean(value)

        if value is not None:
            return value

    return None


def merge_skills(
    db: Session,
    profile_id,
    skills: list,
    source: str,
):
    existing_skills = (
        db.query(ProfileSkill)
        .filter(
            ProfileSkill.profile_id == profile_id
        )
        .all()
    )

    existing = {
        normalize(skill.skill)
        for skill in existing_skills
    }

    for item in skills or []:

        if isinstance(item, dict):
            skill_name = item.get("skill") or item.get("name")
            category = item.get("category")
        else:
            skill_name = item
            category = None

        skill_name = clean(skill_name)

        if not skill_name:
            continue

        key = normalize(skill_name)

        if key in existing:
            continue

        db.add(
            ProfileSkill(
                profile_id=profile_id,
                skill=skill_name,
                category=category,
                source=source,
            )
        )

        existing.add(key)


def merge_projects(
    db: Session,
    profile_id,
    projects: list,
    source: str,
):
    existing_projects = (
        db.query(Project)
        .filter(
            Project.profile_id == profile_id
        )
        .all()
    )

    existing = {
        normalize(project.name)
        for project in existing_projects
    }

    for project_data in projects or []:

        if not isinstance(project_data, dict):
            continue

        name = clean(
            project_data.get("name")
        )

        if not name:
            continue

        key = normalize(name)

        if key in existing:
            continue

        db.add(
            Project(
                profile_id=profile_id,
                name=name,
                description=clean(
                    project_data.get("description")
                ),
                technologies=clean(
                    project_data.get("technologies")
                ),
                project_url=clean(
                    project_data.get("project_url")
                    or project_data.get("url")
                ),
                github_url=clean(
                    project_data.get("github_url")
                ),
                source=source,
            )
        )

        existing.add(key)


def merge_experience(
    db: Session,
    profile_id,
    experiences: list,
    source: str,
):
    existing_experiences = (
        db.query(Experience)
        .filter(
            Experience.profile_id == profile_id
        )
        .all()
    )

    existing = {
        (
            normalize(item.company_name),
            normalize(item.job_title),
        )
        for item in existing_experiences
    }

    for data in experiences or []:

        if not isinstance(data, dict):
            continue

        company = clean(
            data.get("company")
            or data.get("company_name")
        )

        title = clean(
            data.get("title")
            or data.get("job_title")
        )

        if not company or not title:
            continue

        key = (
            normalize(company),
            normalize(title),
        )

        if key in existing:
            continue

        db.add(
            Experience(
                profile_id=profile_id,
                company_name=company,
                job_title=title,
                location=clean(
                    data.get("location")
                ),
                start_date=clean(
                    data.get("start_date")
                    or data.get("year")
                ),
                end_date=clean(
                    data.get("end_date")
                ),
                is_current=bool(
                    data.get("is_current", False)
                ),
                description=clean(
                    data.get("description")
                ),
                source=source,
            )
        )

        existing.add(key)


def merge_education(
    db: Session,
    profile_id,
    education: list,
    source: str,
):
    existing_education = (
        db.query(Education)
        .filter(
            Education.profile_id == profile_id
        )
        .all()
    )

    existing = {
        (
            normalize(item.institution_name),
            normalize(item.degree),
            normalize(item.field_of_study),
        )
        for item in existing_education
    }

    for data in education or []:

        if not isinstance(data, dict):
            continue

        institution = clean(
            data.get("institution")
            or data.get("institution_name")
        )

        degree = clean(
            data.get("degree")
        )

        field = clean(
            data.get("field_of_study")
            or data.get("field")
        )

        if not institution:
            continue

        key = (
            normalize(institution),
            normalize(degree),
            normalize(field),
        )

        if key in existing:
            continue

        db.add(
            Education(
                profile_id=profile_id,
                institution_name=institution,
                degree=degree,
                field_of_study=field,
                start_date=clean(
                    data.get("start_date")
                ),
                end_date=clean(
                    data.get("end_date")
                    or data.get("year")
                ),
                grade=clean(
                    data.get("grade")
                ),
                source=source,
            )
        )

        existing.add(key)


def merge_certifications(
    db: Session,
    profile_id,
    certifications: list,
    source: str,
):
    existing_items = (
        db.query(Certification)
        .filter(
            Certification.profile_id == profile_id
        )
        .all()
    )

    existing = {
        normalize(item.name)
        for item in existing_items
    }

    for data in certifications or []:

        if not isinstance(data, dict):
            continue

        name = clean(
            data.get("name")
        )

        if not name:
            continue

        key = normalize(name)

        if key in existing:
            continue

        db.add(
            Certification(
                profile_id=profile_id,
                name=name,
                issuing_organization=clean(
                    data.get("issuing_organization")
                    or data.get("organization")
                ),
                issue_date=clean(
                    data.get("issue_date")
                ),
                credential_url=clean(
                    data.get("credential_url")
                    or data.get("url")
                ),
                source=source,
            )
        )

        existing.add(key)


def merge_achievements(
    db: Session,
    profile_id,
    achievements: list,
    source: str,
):
    existing_items = (
        db.query(Achievement)
        .filter(
            Achievement.profile_id == profile_id
        )
        .all()
    )

    existing = {
        normalize(item.title)
        for item in existing_items
    }

    for data in achievements or []:

        if not isinstance(data, dict):
            continue

        title = clean(
            data.get("title")
            or data.get("name")
        )

        if not title:
            continue

        key = normalize(title)

        if key in existing:
            continue

        db.add(
            Achievement(
                profile_id=profile_id,
                title=title,
                description=clean(
                    data.get("description")
                ),
                organization=clean(
                    data.get("organization")
                ),
                date=clean(
                    data.get("date")
                ),
                source=source,
            )
        )

        existing.add(key)


def merge_profile_data(
    db: Session,
    profile_id,
    extracted_data: dict,
    source: str,
):
    """
    Merge extracted information into the
    canonical RojgarX profile.

    Duplicate information is ignored.
    New information is added.
    """

    profile = (
        db.query(Profile)
        .filter(
            Profile.id == profile_id
        )
        .first()
    )

    if not profile:
        raise ValueError(
            "Profile not found"
        )

    # -------------------------
    # BASIC PROFILE INFORMATION
    # -------------------------

    profile.full_name = first_non_empty(
        profile.full_name,
        extracted_data.get("name"),
        extracted_data.get("full_name"),
    )

    profile.headline = first_non_empty(
        profile.headline,
        extracted_data.get("headline"),
    )

    profile.summary = first_non_empty(
        profile.summary,
        extracted_data.get("summary"),
    )

    profile.location = first_non_empty(
        profile.location,
        extracted_data.get("location"),
    )

    profile.profile_photo_url = first_non_empty(
        profile.profile_photo_url,
        extracted_data.get("profile_photo_url"),
    )

    profile.github_url = first_non_empty(
        profile.github_url,
        extracted_data.get("github_url"),
    )

    profile.linkedin_url = first_non_empty(
        profile.linkedin_url,
        extracted_data.get("linkedin_url"),
    )

    profile.portfolio_url = first_non_empty(
        profile.portfolio_url,
        extracted_data.get("portfolio_url"),
    )

    # -------------------------
    # COLLECTIONS
    # -------------------------

    merge_skills(
        db,
        profile_id,
        extracted_data.get("skills", []),
        source,
    )

    merge_projects(
        db,
        profile_id,
        extracted_data.get("projects", []),
        source,
    )

    merge_experience(
        db,
        profile_id,
        extracted_data.get("experience", []),
        source,
    )

    merge_education(
        db,
        profile_id,
        extracted_data.get("education", []),
        source,
    )

    merge_certifications(
        db,
        profile_id,
        extracted_data.get("certifications", []),
        source,
    )

    merge_achievements(
        db,
        profile_id,
        extracted_data.get("achievements", []),
        source,
    )

    db.commit()

    db.refresh(profile)

    return profile


def sync_all_profile_sources(
    db: Session,
    profile_id,
):
    """
    Collect Resume + LinkedIn + GitHub + Portfolio data
    and merge everything into the canonical profile.
    """

    from app.models.linkedin import LinkedInProfile
    from app.models.github import (
        GitHubProfile,
        GitHubRepository,
    )
    from app.models.portfolio import PortfolioProfile

    # --------------------------------------------------
    # 1. Verify profile
    # --------------------------------------------------

    profile = (
        db.query(Profile)
        .filter(Profile.id == profile_id)
        .first()
    )

    if not profile:
        raise ValueError("Profile not found")

    # --------------------------------------------------
    # 2. Resume data
    # --------------------------------------------------
    # Resume structured data is already stored in the
    # canonical tables by save_resume_profile().
    #
    # Therefore we don't need to re-extract the resume.
    #
    # Existing resume records are already available in:
    # ProfileSkill / Project / Experience / Education /
    # Achievement / Certification.
    #
    # So Resume is already part of the canonical profile.

    # --------------------------------------------------
    # 3. LinkedIn
    # --------------------------------------------------

    linkedin = (
        db.query(LinkedInProfile)
        .filter(
            LinkedInProfile.profile_id == profile_id
        )
        .first()
    )

    if linkedin:

        linkedin_data = {
            "name": linkedin.full_name,
            "headline": linkedin.headline,
            "email": linkedin.email,
            "linkedin_url": linkedin.profile_url,
            "profile_photo_url": linkedin.profile_photo_url,
        }

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=linkedin_data,
            source="linkedin",
        )

    # --------------------------------------------------
    # 4. GitHub
    # --------------------------------------------------

    github = (
        db.query(GitHubProfile)
        .filter(
            GitHubProfile.profile_id == profile_id
        )
        .first()
    )

    if github:

        github_data = {
            "name": github.name,
            "location": github.location,
            "github_url": github.profile_url,
            "skills": [],
            "projects": [],
        }

        # GitHub repositories → projects
        repositories = (
            db.query(GitHubRepository)
            .filter(
                GitHubRepository.github_profile_id
                == github.id
            )
            .all()
        )

        for repo in repositories:

            technologies = None

            if repo.language:
                technologies = repo.language

            github_data["projects"].append(
                {
                    "name": repo.name,
                    "description": repo.description,
                    "technologies": technologies,
                    "project_url": repo.homepage,
                    "github_url": repo.html_url,
                }
            )

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=github_data,
            source="github",
        )

    # --------------------------------------------------
    # 5. Portfolio
    # --------------------------------------------------

    portfolio = (
        db.query(PortfolioProfile)
        .filter(
            PortfolioProfile.profile_id
            == profile_id
        )
        .first()
    )

    if portfolio:

        portfolio_data = (
            portfolio.extracted_data
            or {}
        )

        portfolio_data = {
            **portfolio_data,
            "portfolio_url": portfolio.portfolio_url,
        }

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=portfolio_data,
            source="portfolio",
        )

    # --------------------------------------------------
    # 6. Final commit
    # --------------------------------------------------

    db.commit()
    db.refresh(profile)

    return profile
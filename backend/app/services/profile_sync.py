from sqlalchemy.orm import Session

from app.models.profile import Profile

from app.services.profile_merger import (
    merge_profile_data,
)


def build_github_merge_data(
    github_data: dict,
) -> dict:

    profile_data = github_data.get(
        "profile",
        {},
    )

    repositories = github_data.get(
        "repositories",
        [],
    )

    skills = []
    projects = []

    for repo in repositories:

        language = repo.get("language")

        if language:
            skills.append(
                {
                    "skill": language,
                    "category": "Programming Language",
                }
            )

        projects.append(
            {
                "name": repo.get("name"),
                "description": repo.get(
                    "description"
                ),
                "project_url": repo.get(
                    "html_url"
                ),
                "github_url": repo.get(
                    "html_url"
                ),
                "technologies": language,
            }
        )

    return {
        "name": profile_data.get("name"),
        "location": profile_data.get(
            "location"
        ),
        "summary": profile_data.get("bio"),
        "github_url": profile_data.get(
            "html_url"
        ),
        "skills": skills,
        "projects": projects,
        "experience": [],
        "education": [],
        "certifications": [],
        "achievements": [],
    }


def build_linkedin_merge_data(
    linkedin_data: dict,
) -> dict:

    return {
        "name": linkedin_data.get("name"),
        "headline": linkedin_data.get("headline"),
        "summary": linkedin_data.get("summary"),
        "location": linkedin_data.get("location"),
        "linkedin_url": (
            linkedin_data.get("profile")
        ),
        "skills": linkedin_data.get(
            "skills",
            []
        ),
        "projects": linkedin_data.get(
            "projects",
            []
        ),
        "experience": linkedin_data.get(
            "experience",
            []
        ),
        "education": linkedin_data.get(
            "education",
            []
        ),
        "certifications": linkedin_data.get(
            "certifications",
            []
        ),
        "achievements": linkedin_data.get(
            "achievements",
            []
        ),
    }


def sync_all_profile_sources(
    db: Session,
    profile_id,
    resume_data: dict | None = None,
    github_data: dict | None = None,
    linkedin_data: dict | None = None,
    portfolio_data: dict | None = None,
):
    """
    Merge all available profile sources into
    the canonical RojgarX profile.

    Sources:
    - resume
    - github
    - linkedin
    - portfolio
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

    # --------------------------------------------------
    # 1. Resume
    # --------------------------------------------------

    if resume_data:

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=resume_data,
            source="resume",
        )

    # --------------------------------------------------
    # 2. GitHub
    # --------------------------------------------------

    if github_data:

        github_merge_data = (
            build_github_merge_data(
                github_data
            )
        )

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=github_merge_data,
            source="github",
        )

    # --------------------------------------------------
    # 3. LinkedIn
    # --------------------------------------------------

    if linkedin_data:

        linkedin_merge_data = (
            build_linkedin_merge_data(
                linkedin_data
            )
        )

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=linkedin_merge_data,
            source="linkedin",
        )

    # --------------------------------------------------
    # 4. Portfolio
    # --------------------------------------------------

    if portfolio_data:

        portfolio_merge_data = {
            **portfolio_data,
            "portfolio_url": portfolio_data.get(
                "portfolio_url"
            ),
        }

        merge_profile_data(
            db=db,
            profile_id=profile_id,
            extracted_data=portfolio_merge_data,
            source="portfolio",
        )

    db.refresh(profile)

    return profile
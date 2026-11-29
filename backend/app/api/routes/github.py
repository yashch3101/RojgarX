import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.profile import Profile
from app.schemas.github import GitHubProfileResponse
from app.services.github.github_fetcher import (
    fetch_github_profile,
    GitHubAPIError,
)
from app.services.github.github_persistence import (
    save_github_data,
)


router = APIRouter(
    prefix="/profile",
    tags=["GitHub"],
)


@router.post(
    "/connect-github",
    response_model=GitHubProfileResponse,
)
def connect_github(
    user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    # --------------------------------------------------
    # 1. Get user's profile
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
    # 2. Check GitHub URL
    # --------------------------------------------------

    if not profile.github_url:
        raise HTTPException(
            status_code=400,
            detail="GitHub URL has not been provided",
        )

    # --------------------------------------------------
    # 3. Fetch GitHub data
    # --------------------------------------------------

    try:
        github_data = fetch_github_profile(
            profile.github_url
        )

    except GitHubAPIError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    # --------------------------------------------------
    # 4. Persist GitHub data
    # --------------------------------------------------

    github_profile = save_github_data(
        db=db,
        profile_id=profile.id,
        github_data=github_data,
    )

    # --------------------------------------------------
    # 5. Build response
    # --------------------------------------------------

    repositories = [
        {
            "name": repository.name,
            "description": repository.description,
            "html_url": repository.html_url,
            "homepage": repository.homepage,
            "language": repository.language,
            "topics": repository.topics or [],
            "stars": repository.stars,
            "forks": repository.forks,
        }
        for repository in github_profile.repositories
    ]

    return {
        "username": github_profile.username,
        "name": github_profile.name,
        "bio": github_profile.bio,
        "avatar_url": github_profile.avatar_url,
        "location": github_profile.location,
        "company": github_profile.company,
        "blog": github_profile.blog,
        "public_repos": github_profile.public_repos,
        "profile_url": github_profile.profile_url,
        "repositories": repositories,
    }
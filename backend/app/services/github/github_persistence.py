from sqlalchemy.orm import Session
from datetime import datetime

from app.models.github import (
    GitHubProfile,
    GitHubRepository,
)


def save_github_data(
    db: Session,
    profile_id,
    github_data: dict,
):
    profile_data = github_data["profile"]
    repositories = github_data["repositories"]

    # --------------------------------------------------
    # 1. Existing GitHub profile
    # --------------------------------------------------

    github_profile = (
        db.query(GitHubProfile)
        .filter(
            GitHubProfile.profile_id == profile_id
        )
        .first()
    )

    # --------------------------------------------------
    # 2. Create if not exists
    # --------------------------------------------------

    if not github_profile:

        github_profile = GitHubProfile(
            profile_id=profile_id,
            username=profile_data["login"],
            name=profile_data.get("name"),
            bio=profile_data.get("bio"),
            avatar_url=profile_data.get("avatar_url"),
            location=profile_data.get("location"),
            company=profile_data.get("company"),
            blog=profile_data.get("blog"),
            public_repos=profile_data.get(
                "public_repos"
            ),
            profile_url=profile_data["html_url"],
            raw_data=profile_data,
        )

        db.add(github_profile)
        db.flush()

    else:

        github_profile.username = profile_data["login"]
        github_profile.name = profile_data.get("name")
        github_profile.bio = profile_data.get("bio")
        github_profile.avatar_url = profile_data.get(
            "avatar_url"
        )
        github_profile.location = profile_data.get(
            "location"
        )
        github_profile.company = profile_data.get(
            "company"
        )
        github_profile.blog = profile_data.get(
            "blog"
        )
        github_profile.public_repos = profile_data.get(
            "public_repos"
        )
        github_profile.profile_url = profile_data[
            "html_url"
        ]
        github_profile.raw_data = profile_data

        db.flush()

    # --------------------------------------------------
    # 3. Replace old GitHub repositories
    # --------------------------------------------------

    db.query(GitHubRepository).filter(
        GitHubRepository.github_profile_id
        == github_profile.id
    ).delete(
        synchronize_session=False
    )

    # --------------------------------------------------
    # 4. Save repositories
    # --------------------------------------------------

    for repo in repositories:

        if repo.get("fork"):
            continue

        created_at = None

        if repo.get("created_at"):
            created_at = datetime.fromisoformat(
                repo["created_at"].replace("Z", "+00:00")
            )

        repository = GitHubRepository(
            github_profile_id=github_profile.id,
            name=repo["name"],
            description=repo.get("description"),
            html_url=repo["html_url"],
            homepage=repo.get("homepage"),
            language=repo.get("language"),
            topics=repo.get("topics", []),
            stars=repo.get(
                "stargazers_count",
                0,
            ),
            forks=repo.get(
                "forks_count",
                0,
            ),
            created_at=created_at,
            raw_data=repo,
        )

        db.add(repository)

    db.commit()
    db.refresh(github_profile)

    return github_profile
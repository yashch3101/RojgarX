from pydantic import BaseModel, HttpUrl, Field


class GitHubConnectRequest(BaseModel):
    github_url: HttpUrl


class GitHubRepositoryResponse(BaseModel):
    name: str
    description: str | None = None
    html_url: str
    homepage: str | None = None
    language: str | None = None
    topics: list[str] = Field(default_factory=list)
    stars: int = 0
    forks: int = 0


class GitHubProfileResponse(BaseModel):
    username: str
    name: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    location: str | None = None
    company: str | None = None
    blog: str | None = None
    public_repos: int | None = None
    profile_url: str
    repositories: list[GitHubRepositoryResponse] = Field(
        default_factory=list
    )
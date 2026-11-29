from pydantic import BaseModel, HttpUrl


class SocialLinksUpdate(BaseModel):
    github_url: HttpUrl | None = None
    linkedin_url: HttpUrl | None = None
    portfolio_url: HttpUrl | None = None
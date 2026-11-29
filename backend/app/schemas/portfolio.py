from typing import Any

from pydantic import BaseModel, Field, HttpUrl


class PortfolioConnectRequest(BaseModel):
    portfolio_url: HttpUrl


class PortfolioExtraction(BaseModel):
    name: str | None = None
    headline: str | None = None
    summary: str | None = None

    skills: list[str] = Field(default_factory=list)
    projects: list[dict[str, Any]] = Field(default_factory=list)
    experience: list[dict[str, Any]] = Field(default_factory=list)
    education: list[dict[str, Any]] = Field(default_factory=list)
    certifications: list[dict[str, Any]] = Field(default_factory=list)
    achievements: list[dict[str, Any]] = Field(default_factory=list)
    links: list[dict[str, str]] = Field(default_factory=list)


class PortfolioResponse(BaseModel):
    id: str
    profile_id: str
    portfolio_url: str

    extracted_name: str | None = None
    extracted_headline: str | None = None
    extracted_summary: str | None = None

    extracted_data: dict[str, Any] | None = None
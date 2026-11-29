import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class JobBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    company_name: str = Field(..., min_length=1, max_length=255)
    company_logo_url: HttpUrl | None = None

    description: str = Field(..., min_length=1)

    location: str | None = Field(default=None, max_length=255)

    work_mode: str = Field(
        default="onsite",
        pattern="^(remote|hybrid|onsite)$",
    )

    employment_type: str = Field(
        default="full_time",
        pattern="^(full_time|part_time|internship|contract)$",
    )

    salary_min: int | None = Field(default=None, ge=0)
    salary_max: int | None = Field(default=None, ge=0)
    salary_currency: str = Field(default="INR", max_length=10)

    required_skills: list[str] = Field(default_factory=list)

    experience_min: int | None = Field(default=None, ge=0)
    experience_max: int | None = Field(default=None, ge=0)

    application_url: HttpUrl

    source: str = Field(default="admin", max_length=100)


class JobCreate(JobBase):
    pass


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID

    title: str
    company_name: str
    company_logo_url: str | None

    description: str
    location: str | None

    work_mode: str
    employment_type: str

    salary_min: int | None
    salary_max: int | None
    salary_currency: str

    required_skills: list[str]

    experience_min: int | None
    experience_max: int | None

    application_url: str
    source: str

    is_active: bool
    posted_at: datetime
    expires_at: datetime | None

    created_at: datetime
    updated_at: datetime


class JobListResponse(BaseModel):
    items: list[JobResponse]
    total: int
    page: int
    limit: int
    has_next: bool


class RecommendedJobResponse(JobResponse):
    match_percentage: float = Field(
        default=0,
        ge=0,
        le=100,
    )

    matched_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)

    is_saved: bool = False


class RecommendedJobListResponse(BaseModel):
    items: list[RecommendedJobResponse]
    total: int
    page: int
    limit: int
    has_next: bool


class SaveJobResponse(BaseModel):
    message: str
    job_id: uuid.UUID
    is_saved: bool
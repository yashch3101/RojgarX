from pydantic import BaseModel, Field, field_validator


class SkillExtraction(BaseModel):
    skill: str
    category: str | None = None


class ProjectExtraction(BaseModel):
    name: str | None = None
    description: str | None = None
    technologies: str | None = None
    project_url: str | None = None
    github_url: str | None = None

    @field_validator("technologies", mode="before")
    @classmethod
    def normalize_technologies(cls, v):
        if v is None:
            return None
        if isinstance(v, list):
            parts = [str(item).strip() for item in v if item is not None and str(item).strip()]
            return ", ".join(parts) if parts else None
        return str(v).strip() or None


class ExperienceExtraction(BaseModel):
    company_name: str | None = None
    job_title: str | None = None
    location: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    is_current: bool = False
    description: str | None = None


class EducationExtraction(BaseModel):
    institution_name: str | None = None
    degree: str | None = None
    field_of_study: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    grade: str | None = None


class AchievementExtraction(BaseModel):
    title: str | None = None
    description: str | None = None
    organization: str | None = None
    date: str | None = None


class CertificationExtraction(BaseModel):
    name: str | None = None
    issuing_organization: str | None = None
    issue_date: str | None = None
    credential_url: str | None = None


class ResumeProfileExtraction(BaseModel):

    # Basic profile
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None

    headline: str | None = None
    summary: str | None = None
    location: str | None = None

    # Skills
    skills: list[SkillExtraction] = Field(
        default_factory=list
    )

    # Projects
    projects: list[ProjectExtraction] = Field(
        default_factory=list
    )

    # Experience
    experiences: list[ExperienceExtraction] = Field(
        default_factory=list
    )

    # Education
    education: list[EducationExtraction] = Field(
        default_factory=list
    )

    # Achievements
    achievements: list[AchievementExtraction] = Field(
        default_factory=list
    )

    # Certifications
    certifications: list[CertificationExtraction] = Field(
        default_factory=list
    )
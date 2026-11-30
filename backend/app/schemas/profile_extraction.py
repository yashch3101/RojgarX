from pydantic import BaseModel, field_validator
from typing import Optional, List


class SkillData(BaseModel):
    skill: str
    category: Optional[str] = None


class ProjectData(BaseModel):
    name: str
    description: Optional[str] = None
    technologies: Optional[str] = None
    project_url: Optional[str] = None
    github_url: Optional[str] = None

    @field_validator("technologies", mode="before")
    @classmethod
    def normalize_technologies(cls, v):
        if v is None:
            return None
        if isinstance(v, list):
            parts = [str(item).strip() for item in v if item is not None and str(item).strip()]
            return ", ".join(parts) if parts else None
        return str(v).strip() or None


class ExperienceData(BaseModel):
    company_name: str
    job_title: str
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_current: bool = False
    description: Optional[str] = None


class EducationData(BaseModel):
    institution_name: str
    degree: Optional[str] = None
    field_of_study: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    grade: Optional[str] = None


class AchievementData(BaseModel):
    title: str
    description: Optional[str] = None
    organization: Optional[str] = None
    date: Optional[str] = None


class CertificationData(BaseModel):
    name: str
    issuing_organization: Optional[str] = None
    issue_date: Optional[str] = None
    credential_url: Optional[str] = None


class ExtractedProfile(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    headline: Optional[str] = None
    summary: Optional[str] = None
    location: Optional[str] = None

    skills: List[SkillData] = []
    projects: List[ProjectData] = []
    experiences: List[ExperienceData] = []
    education: List[EducationData] = []
    achievements: List[AchievementData] = []
    certifications: List[CertificationData] = []
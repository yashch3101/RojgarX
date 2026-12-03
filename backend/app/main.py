import os
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.database import Base, engine

from app.models.scheduled_interview import ScheduledInterview

from app.models import (
    User, 
    OTPVerification,
    Resume,
    Profile,
    ProfileSkill,
    Experience,
    Education,
    Project,
    Certification,
    Achievement,

    GitHubProfile,
    GitHubRepository,
    LinkedInProfile,
    PortfolioProfile,

    InterviewSession,
    InterviewQuestion,
    InterviewAnswer,
    IntegrityEvent,

    Job,
    SavedJob,

    FreelanceProject, 
    FreelanceProposal, 
    SavedFreelanceProject,
    DegreeProgram,
    DegreeEnrollment,
)

from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.resume import router as resume_router
from app.api.routes.profile import router as profile_router
from app.api.routes.github import router as github_router
from app.api.routes.linkedin import router as linkedin_router
from app.api.routes.portfolio import router as portfolio_router
from app.api.routes.interview import router as interview_router
from app.api.routes.jobs import router as jobs_router
from app.api.routes.notifications import router as notifications_router
from app.api.routes.freelance import router as freelance_router
from app.api.routes import degree, hr
from app.api.routes.ai_coach import router as ai_coach_router
from app.api.routes.scheduled_interviews import router as scheduled_interviews_router


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
)

os.makedirs("uploads/avatars", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)


app.include_router(health_router)
app.include_router(auth_router)
app.include_router(resume_router)
app.include_router(profile_router)
app.include_router(github_router)
app.include_router(linkedin_router)
app.include_router(portfolio_router)
app.include_router(interview_router)
app.include_router(jobs_router)
app.include_router(notifications_router)
app.include_router(freelance_router)
app.include_router(degree.router)
app.include_router(hr.router)
app.include_router(ai_coach_router)
app.include_router(scheduled_interviews_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to RojgarX API",
        "status": "running",
    }
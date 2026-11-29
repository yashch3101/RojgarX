import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import asc, desc, select
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.freelance import (
    FreelanceProject,
    FreelanceProposal,
    SavedFreelanceProject,
)

router = APIRouter(prefix="/freelance", tags=["Freelance"])


class ProjectCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = ""
    client_name: str = "Verified Client"
    skills: List[str] = Field(default_factory=list)
    pricing_type: str = "Fixed Price"  # Hourly | Fixed Price
    work_mode: str = "Remote"  # Remote | Part Time | On-site
    rate_label: str
    budget_label: str
    budget_min: int = 0
    budget_max: int = 0
    est_time_label: str = "Est. 7 - 14 days"
    logo_url: Optional[str] = None
    is_featured: bool = False


class ProposalCreateRequest(BaseModel):
    bid_amount: str = Field(..., min_length=1, max_length=80)
    delivery_days: Optional[int] = Field(default=None, ge=1, le=365)
    proposal_note: Optional[str] = ""


def _seed_if_empty(db: Session) -> None:
    existing = db.scalar(select(FreelanceProject.id).limit(1))
    if existing:
        return

    samples = [
        FreelanceProject(
            title="UI/UX Designer for SaaS Dashboard",
            description="Design a modern SaaS analytics dashboard and reusable design system in Figma.",
            client_name="Figma Studio Client",
            logo_url="https://cdn.iconscout.com/icon/free/png-256/free-figma-3521404-2944870.png",
            skills=["Figma", "Design System", "Dashboard"],
            pricing_type="Hourly",
            work_mode="Remote",
            rate_label="₹800 - ₹1,200 /hr",
            budget_label="₹25,000 - ₹40,000",
            budget_min=25000,
            budget_max=40000,
            est_time_label="Est. 20 - 30 hrs / week",
            is_featured=True,
            status="open",
        ),
        FreelanceProject(
            title="WordPress Website Development",
            description="Build a responsive business website on WordPress with Elementor and on-page SEO.",
            client_name="WP Growth Client",
            logo_url="https://cdn.iconscout.com/icon/free/png-256/free-wordpress-201-1175052.png",
            skills=["WordPress", "Elementor", "SEO"],
            pricing_type="Fixed Price",
            work_mode="Remote",
            rate_label="₹15,000 - ₹30,000",
            budget_label="₹15,000 - ₹30,000",
            budget_min=15000,
            budget_max=30000,
            est_time_label="Est. 7 - 10 days",
            is_featured=False,
            status="open",
        ),
        FreelanceProject(
            title="Mobile App Developer (Flutter)",
            description="Develop cross-platform Flutter mobile app with Firebase auth and REST APIs.",
            client_name="AppVenture Labs",
            logo_url="https://cdn.iconscout.com/icon/free/png-256/free-google-1772223-1507807.png",
            skills=["Flutter", "Firebase", "API Integration"],
            pricing_type="Fixed Price",
            work_mode="Remote",
            rate_label="₹40,000 - ₹70,000",
            budget_label="₹40,000 - ₹70,000",
            budget_min=40000,
            budget_max=70000,
            est_time_label="Est. 15 - 20 days",
            is_featured=False,
            status="open",
        ),
        FreelanceProject(
            title="Shopify Store Customization",
            description="Customize Shopify theme, Liquid templates, and checkout flow for an Indian D2C brand.",
            client_name="D2C Commerce",
            logo_url="https://cdn.iconscout.com/icon/free/png-256/free-shopify-226579.png",
            skills=["Shopify", "Liquid", "E-commerce"],
            pricing_type="Hourly",
            work_mode="Part Time",
            rate_label="₹600 - ₹900 /hr",
            budget_label="₹10,000 - ₹15,000",
            budget_min=10000,
            budget_max=15000,
            est_time_label="Est. 10 - 15 hrs / week",
            is_featured=False,
            status="open",
        ),
    ]
    db.add_all(samples)
    db.commit()


def _serialize_project(project: FreelanceProject, bookmarked_ids: set[uuid.UUID]) -> dict:
    return {
        "id": str(project.id),
        "title": project.title,
        "description": project.description or "",
        "client_name": project.client_name,
        "logo": project.logo_url,
        "skills": project.skills or [],
        "type": project.pricing_type,
        "workMode": project.work_mode,
        "rate": project.rate_label,
        "totalPrice": project.budget_label,
        "budgetMin": project.budget_min,
        "budgetMax": project.budget_max,
        "estTime": project.est_time_label,
        "isFeatured": project.is_featured,
        "status": project.status,
        "isBookmarked": project.id in bookmarked_ids,
        "createdAt": project.created_at.isoformat() if project.created_at else None,
    }


@router.get("/projects")
def list_freelance_projects(
    search: Optional[str] = Query(default=None),
    filter: Optional[str] = Query(default="All"),
    sort: Optional[str] = Query(default="newest"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    _seed_if_empty(db)

    stmt = select(FreelanceProject).where(FreelanceProject.status == "open")

    if filter and filter != "All":
        if filter in ("Hourly", "Fixed Price"):
            stmt = stmt.where(FreelanceProject.pricing_type == filter)
        elif filter in ("Remote", "Part Time", "On-site"):
            stmt = stmt.where(FreelanceProject.work_mode == filter)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(FreelanceProject.title.ilike(pattern))

    if sort == "budget_high":
        stmt = stmt.order_by(desc(FreelanceProject.budget_max), desc(FreelanceProject.created_at))
    elif sort == "budget_low":
        stmt = stmt.order_by(asc(FreelanceProject.budget_max), desc(FreelanceProject.created_at))
    elif sort == "featured":
        stmt = stmt.order_by(desc(FreelanceProject.is_featured), desc(FreelanceProject.created_at))
    else:
        stmt = stmt.order_by(desc(FreelanceProject.created_at))

    all_matching = db.scalars(stmt).all()
    total = len(all_matching)
    paginated = all_matching[offset : offset + limit]

    saved_rows = db.scalars(
        select(SavedFreelanceProject.project_id).where(
            SavedFreelanceProject.user_id == current_user_id
        )
    ).all()
    bookmarked_ids: set[uuid.UUID] = set(saved_rows)

    return {
        "items": [_serialize_project(p, bookmarked_ids) for p in paginated],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


@router.post("/projects")
def create_freelance_project(
    payload: ProjectCreateRequest,
    current_user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    project = FreelanceProject(
        owner_id=current_user_id,
        title=payload.title.strip(),
        description=(payload.description or "").strip(),
        client_name=payload.client_name.strip() or "Verified Client",
        logo_url=payload.logo_url,
        skills=[s.strip() for s in payload.skills if s.strip()],
        pricing_type=payload.pricing_type,
        work_mode=payload.work_mode,
        rate_label=payload.rate_label.strip(),
        budget_label=payload.budget_label.strip(),
        budget_min=payload.budget_min,
        budget_max=payload.budget_max or payload.budget_min,
        est_time_label=payload.est_time_label.strip(),
        is_featured=payload.is_featured,
        status="open",
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    return {
        "message": "Freelance project created successfully",
        "project": _serialize_project(project, set()),
    }


@router.post("/projects/{project_id}/apply")
def apply_to_freelance_project(
    project_id: uuid.UUID,
    payload: ProposalCreateRequest,
    current_user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    project = db.scalar(select(FreelanceProject).where(FreelanceProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Freelance project not found")

    proposal = FreelanceProposal(
        project_id=project.id,
        freelancer_id=current_user_id,
        bid_amount=payload.bid_amount.strip(),
        delivery_days=payload.delivery_days,
        proposal_note=(payload.proposal_note or "").strip(),
        status="submitted",
    )
    db.add(proposal)
    db.commit()
    db.refresh(proposal)

    return {
        "message": "Proposal submitted successfully",
        "proposal": {
            "id": str(proposal.id),
            "projectId": str(proposal.project_id),
            "projectTitle": project.title,
            "bidAmount": proposal.bid_amount,
            "deliveryDays": proposal.delivery_days,
            "proposalNote": proposal.proposal_note,
            "status": proposal.status,
            "createdAt": proposal.created_at.isoformat() if proposal.created_at else None,
        },
    }


@router.post("/projects/{project_id}/bookmark")
def toggle_bookmark_project(
    project_id: uuid.UUID,
    current_user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    project = db.scalar(select(FreelanceProject).where(FreelanceProject.id == project_id))
    if not project:
        raise HTTPException(status_code=404, detail="Freelance project not found")

    existing = db.scalar(
        select(SavedFreelanceProject).where(
            SavedFreelanceProject.user_id == current_user_id,
            SavedFreelanceProject.project_id == project_id,
        )
    )

    if existing:
        db.delete(existing)
        db.commit()
        return {"projectId": str(project_id), "bookmarked": False}

    saved = SavedFreelanceProject(user_id=current_user_id, project_id=project_id)
    db.add(saved)
    db.commit()
    return {"projectId": str(project_id), "bookmarked": True}


@router.get("/my-work")
def get_freelance_my_work(
    current_user_id: uuid.UUID = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    stmt = (
        select(FreelanceProposal)
        .where(FreelanceProposal.freelancer_id == current_user_id)
        .order_by(desc(FreelanceProposal.created_at))
    )
    proposals = db.scalars(stmt).all()

    project_ids = list({pr.project_id for pr in proposals})
    project_map: dict[uuid.UUID, str] = {}
    if project_ids:
        project_map = {
            p.id: p.title
            for p in db.scalars(
                select(FreelanceProject).where(FreelanceProject.id.in_(project_ids))
            ).all()
        }

    serialized_proposals = [
        {
            "id": str(pr.id),
            "projectId": str(pr.project_id),
            "projectTitle": project_map.get(pr.project_id, "Freelance Project"),
            "bidAmount": pr.bid_amount,
            "deliveryDays": pr.delivery_days,
            "proposalNote": pr.proposal_note or "",
            "status": pr.status,
            "createdAt": pr.created_at.isoformat() if pr.created_at else None,
        }
        for pr in proposals
    ]

    return {
        "proposals": serialized_proposals,
        "activeWork": [p for p in serialized_proposals if p["status"] in ("shortlisted", "accepted")],
        "payouts": {
            "currency": "INR",
            "totalEarned": 0,
            "pendingEscrow": 0,
        },
    }
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.degree import DegreeProgram, DegreeEnrollment

router = APIRouter(prefix="/degrees", tags=["Degrees"])


class DegreeCreatePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    category: str = Field(..., min_length=2, max_length=50)
    university: str = Field(..., min_length=2, max_length=180)
    logo_url: Optional[str] = None
    duration: str = Field(..., min_length=2, max_length=60)
    level: str = Field(..., min_length=2, max_length=60)
    is_ugc_entitled: bool = True
    price_label: str = Field(..., min_length=1, max_length=60)
    price_per: str = Field(default="/ Sem", max_length=40)
    total_fees_label: str = Field(..., min_length=1, max_length=80)
    installment_amount: int = 0
    emi_option: Optional[str] = None
    short_desc: str = Field(..., min_length=3)
    overview: Optional[str] = None
    eligibility: str = Field(default="10+2 or equivalent from a recognized board.")
    specializations: List[str] = Field(default_factory=list)
    highlights: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=lambda: ["Online Classes", "Career Support"])
    is_popular: bool = True


class DegreeUpdatePayload(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    university: Optional[str] = None
    logo_url: Optional[str] = None
    duration: Optional[str] = None
    level: Optional[str] = None
    is_ugc_entitled: Optional[bool] = None
    price_label: Optional[str] = None
    price_per: Optional[str] = None
    total_fees_label: Optional[str] = None
    installment_amount: Optional[int] = None
    emi_option: Optional[str] = None
    short_desc: Optional[str] = None
    overview: Optional[str] = None
    eligibility: Optional[str] = None
    specializations: Optional[List[str]] = None
    highlights: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    is_popular: Optional[bool] = None
    is_active: Optional[bool] = None


class EnrollPayload(BaseModel):
    notes: Optional[str] = None


def _serialize_degree(d: DegreeProgram) -> dict:
    logo = d.logo_url or (
        f"https://ui-avatars.com/api/?name={d.university[:2].upper()}&background=0E1629&color=FF6B00&rounded=true&bold=true"
    )
    return {
        "id": str(d.id),
        "logo": logo,
        "title": d.title,
        "category": d.category,
        "university": d.university,
        "duration": d.duration,
        "type": d.level,
        "is_ugc_entitled": d.is_ugc_entitled,
        "price": d.price_label,
        "pricePer": d.price_per,
        "totalFees": d.total_fees_label,
        "installmentAmount": d.installment_amount,
        "emiOption": d.emi_option or "Flexible EMI options available",
        "desc": d.short_desc,
        "overview": d.overview,
        "eligibility": d.eligibility,
        "specializations": d.specializations or [],
        "highlights": d.highlights or [],
        "tags": d.tags or [],
        "isPopular": d.is_popular,
    }


@router.get("")
def list_degrees(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    max_installment: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(DegreeProgram).filter(DegreeProgram.is_active.is_(True))

    if category and category.lower() not in ("all", "more"):
        query = query.filter(DegreeProgram.category.ilike(category.strip()))

    if level and level.lower() != "all":
        query = query.filter(DegreeProgram.level.ilike(level.strip()))

    if max_installment is not None and max_installment > 0:
        query = query.filter(DegreeProgram.installment_amount <= max_installment)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            DegreeProgram.title.ilike(term)
            | DegreeProgram.university.ilike(term)
            | DegreeProgram.category.ilike(term)
            | DegreeProgram.short_desc.ilike(term)
        )

    items = query.order_by(DegreeProgram.is_popular.desc(), DegreeProgram.created_at.desc()).all()
    return {"items": [_serialize_degree(x) for x in items], "total": len(items)}


@router.get("/{degree_id}")
def get_degree_detail(degree_id: UUID, db: Session = Depends(get_db)):
    degree = db.query(DegreeProgram).filter(
        DegreeProgram.id == degree_id,
        DegreeProgram.is_active.is_(True),
    ).first()
    if not degree:
        raise HTTPException(status_code=404, detail="Degree not found")
    return _serialize_degree(degree)


@router.post("", status_code=201)
def create_degree(
    payload: DegreeCreatePayload,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    degree = DegreeProgram(
        created_by=UUID(user_id),
        title=payload.title.strip(),
        category=payload.category.strip(),
        university=payload.university.strip(),
        logo_url=payload.logo_url,
        duration=payload.duration.strip(),
        level=payload.level.strip(),
        is_ugc_entitled=payload.is_ugc_entitled,
        price_label=payload.price_label.strip(),
        price_per=payload.price_per.strip(),
        total_fees_label=payload.total_fees_label.strip(),
        installment_amount=payload.installment_amount,
        emi_option=payload.emi_option,
        short_desc=payload.short_desc.strip(),
        overview=(payload.overview or payload.short_desc).strip(),
        eligibility=payload.eligibility.strip(),
        specializations=payload.specializations,
        highlights=payload.highlights,
        tags=payload.tags,
        is_popular=payload.is_popular,
        is_active=True,
    )
    db.add(degree)
    db.commit()
    db.refresh(degree)
    return _serialize_degree(degree)


@router.patch("/{degree_id}")
def update_degree(
    degree_id: UUID,
    payload: DegreeUpdatePayload,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    degree = db.query(DegreeProgram).filter(DegreeProgram.id == degree_id).first()
    if not degree:
        raise HTTPException(status_code=404, detail="Degree not found")

    updates = payload.model_dump(exclude_unset=True)
    if "type" in updates and "level" not in updates:
        updates["level"] = updates.pop("type")

    for field, val in updates.items():
        setattr(degree, field, val)

    db.commit()
    db.refresh(degree)
    return _serialize_degree(degree)


@router.delete("/{degree_id}")
def delete_degree(
    degree_id: UUID,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    degree = db.query(DegreeProgram).filter(DegreeProgram.id == degree_id).first()
    if not degree:
        raise HTTPException(status_code=404, detail="Degree not found")
    degree.is_active = False
    db.commit()
    return {"deleted": True, "id": str(degree_id)}


@router.post("/{degree_id}/enroll", status_code=201)
def enroll_degree(
    degree_id: UUID,
    payload: EnrollPayload = EnrollPayload(),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    degree = db.query(DegreeProgram).filter(
        DegreeProgram.id == degree_id,
        DegreeProgram.is_active.is_(True),
    ).first()
    if not degree:
        raise HTTPException(status_code=404, detail="Degree not found")

    existing = db.query(DegreeEnrollment).filter(
        DegreeEnrollment.degree_id == degree_id,
        DegreeEnrollment.user_id == UUID(user_id),
    ).first()
    if existing:
        if payload.notes:
            existing.notes = payload.notes
            db.commit()
            db.refresh(existing)
        return {
            "id": str(existing.id),
            "degree_id": str(degree_id),
            "status": existing.status,
            "already_enrolled": True,
        }

    enrollment = DegreeEnrollment(
        degree_id=degree_id,
        user_id=UUID(user_id),
        status="interested",
        notes=payload.notes,
    )
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return {
        "id": str(enrollment.id),
        "degree_id": str(degree_id),
        "status": enrollment.status,
        "already_enrolled": False,
    }


@router.get("/enrollments/me")
def my_enrollments(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(DegreeEnrollment, DegreeProgram)
        .join(DegreeProgram, DegreeEnrollment.degree_id == DegreeProgram.id)
        .filter(DegreeEnrollment.user_id == UUID(user_id))
        .order_by(DegreeEnrollment.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": str(enr.id),
                "status": enr.status,
                "notes": enr.notes,
                "created_at": enr.created_at.isoformat() if enr.created_at else None,
                "degree": _serialize_degree(deg),
            }
            for enr, deg in rows
        ]
    }
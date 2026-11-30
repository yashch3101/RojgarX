from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.degree import DegreeProgram, DegreeEnrollment
from app.models.user import User
from app.models.notification import Notification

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


DEFAULT_DEGREES = [
    {
        "title": "Online B.Tech",
        "category": "B.Tech",
        "university": "Sharda University",
        "logo_url": "https://ui-avatars.com/api/?name=SU&background=0D3B66&color=fff&rounded=true&bold=true",
        "duration": "4 Years",
        "level": "UG Degree",
        "price_label": "₹25,000",
        "price_per": "/ Sem",
        "total_fees_label": "Total Fees: ₹2,00,000",
        "installment_amount": 25000,
        "emi_option": "No-cost EMI options available from ₹4,200/month",
        "short_desc": "Specializations in CSE, ECE, ME, Civil, AI & DS and more.",
        "overview": "Designed for aspiring engineers seeking flexible online learning with live weekend/evening sessions and hands-on lab projects.",
        "eligibility": "10+2 with PCM (minimum 50% marks) or equivalent.",
        "specializations": ["Computer Science (CSE)", "AI & Data Science", "Electronics & Comm.", "Mechanical"],
        "highlights": ["Live interactive faculty sessions", "Capstone & industry projects", "Resume & placement cell support"],
        "tags": ["Live Classes", "Industry Projects", "Placement Support"],
    },
    {
        "title": "Online BBA",
        "category": "BBA",
        "university": "Amity University Online",
        "logo_url": "https://ui-avatars.com/api/?name=AM&background=F4A261&color=fff&rounded=true&bold=true",
        "duration": "3 Years",
        "level": "UG Degree",
        "price_label": "₹18,000",
        "price_per": "/ Sem",
        "total_fees_label": "Total Fees: ₹1,08,000",
        "installment_amount": 18000,
        "emi_option": "Flexible semester & monthly EMI plans available",
        "short_desc": "Build strong business fundamentals and leadership skills.",
        "overview": "Covers management, marketing, finance, and analytics through real-world business case studies and virtual mentoring.",
        "eligibility": "10+2 pass from a recognized board.",
        "specializations": ["Marketing & Sales", "Finance & Accounting", "Digital Business", "HR Management"],
        "highlights": ["Case-based learning modules", "Virtual business simulations", "Career guidance & mock interviews"],
        "tags": ["Live Classes", "Case Studies", "Career Support"],
    },
    {
        "title": "Online MBA",
        "category": "MBA",
        "university": "Manipal University Jaipur",
        "logo_url": "https://ui-avatars.com/api/?name=MU&background=E76F51&color=fff&rounded=true&bold=true",
        "duration": "2 Years",
        "level": "PG Degree",
        "price_label": "₹30,000",
        "price_per": "/ Sem",
        "total_fees_label": "Total Fees: ₹1,20,000",
        "installment_amount": 30000,
        "emi_option": "Zero-interest EMI options available across 4 semesters",
        "short_desc": "Dual specialization with industry-oriented curriculum.",
        "overview": "Built for working professionals and graduates aiming for leadership roles with dual electives and mentorship.",
        "eligibility": "Bachelor's degree (minimum 50% aggregate) from a recognized university.",
        "specializations": ["Analytics & Data Science", "Finance", "Product & Operations", "HR"],
        "highlights": ["1-on-1 industry mentor sessions", "Live workshops & peer networking", "Placement assistance portal"],
        "tags": ["Live Classes", "Industry Mentorship", "Placement Support"],
    },
    {
        "title": "Online BCA",
        "category": "BCA",
        "university": "IGNOU",
        "logo_url": "https://ui-avatars.com/api/?name=IG&background=2A9D8F&color=fff&rounded=true&bold=true",
        "duration": "3 Years",
        "level": "UG Degree",
        "price_label": "₹7,200",
        "price_per": "/ Year",
        "total_fees_label": "Total Fees: ₹21,600",
        "installment_amount": 7200,
        "emi_option": "Annual & installment fee payment support",
        "short_desc": "Affordable and flexible learning for a successful IT career.",
        "overview": "Strong foundation in programming, databases, web development, and software engineering at a budget-friendly fee.",
        "eligibility": "10+2 or equivalent from a recognized board.",
        "specializations": ["Software Development", "Database Systems", "Web Technologies", "Cloud Basics"],
        "highlights": ["Most affordable UGC online BCA", "Structured printed & digital study material", "Pan-India exam centers"],
        "tags": ["Self Paced", "Study Material", "Exam Support"],
    },
    {
        "title": "Online MCA",
        "category": "MCA",
        "university": "Lovely Professional University (LPU)",
        "logo_url": "https://ui-avatars.com/api/?name=LU&background=6366F1&color=fff&rounded=true&bold=true",
        "duration": "2 Years",
        "level": "PG Degree",
        "price_label": "₹22,500",
        "price_per": "/ Sem",
        "total_fees_label": "Total Fees: ₹90,000",
        "installment_amount": 22500,
        "emi_option": "Monthly EMI options available",
        "short_desc": "Full-stack engineering, cloud computing & AI applications.",
        "overview": "Advanced computer applications program focused on modern software architecture, cloud deployment, and practical coding.",
        "eligibility": "BCA / B.Sc (CS/IT) or Bachelor’s degree with Mathematics.",
        "specializations": ["Full Stack Web & Mobile", "Cloud & DevOps", "AI & Machine Learning", "Cyber Security"],
        "highlights": ["Coding labs & real-world capstones", "Tech career coaching", "Flexible online exams"],
        "tags": ["Live Classes", "Coding Labs", "Placement Support"],
    },
    {
        "title": "Online M.Tech",
        "category": "M.Tech",
        "university": "Chandigarh University Online",
        "logo_url": "https://ui-avatars.com/api/?name=CU&background=0EA5E9&color=fff&rounded=true&bold=true",
        "duration": "2 Years",
        "level": "PG Degree",
        "price_label": "₹28,000",
        "price_per": "/ Sem",
        "total_fees_label": "Total Fees: ₹1,12,000",
        "installment_amount": 28000,
        "emi_option": "Easy EMI plans available",
        "short_desc": "Advanced engineering research, system design & specialization.",
        "overview": "Tailored for engineers looking to deepen technical expertise in specialized domains without leaving their current job.",
        "eligibility": "B.E. / B.Tech or equivalent degree in relevant discipline.",
        "specializations": ["Computer Science & Engg.", "Data Analytics", "Embedded Systems"],
        "highlights": ["Research & technical dissertation", "Experienced engineering faculty", "Flexible working-professional schedule"],
        "tags": ["Live Classes", "Research Projects", "Career Support"],
    },
]


def seed_default_degrees_if_needed(db: Session) -> None:
    if db.query(DegreeProgram.id).first() is not None:
        return

    for item in DEFAULT_DEGREES:
        db.add(
            DegreeProgram(
                title=item["title"],
                category=item["category"],
                university=item["university"],
                logo_url=item["logo_url"],
                duration=item["duration"],
                level=item["level"],
                is_ugc_entitled=True,
                price_label=item["price_label"],
                price_per=item["price_per"],
                total_fees_label=item["total_fees_label"],
                installment_amount=item["installment_amount"],
                emi_option=item["emi_option"],
                short_desc=item["short_desc"],
                overview=item["overview"],
                eligibility=item["eligibility"],
                specializations=item["specializations"],
                highlights=item["highlights"],
                tags=item["tags"],
                is_popular=True,
                is_active=True,
            )
        )
    db.commit()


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
        "overview": d.overview or d.short_desc,
        "eligibility": d.eligibility,
        "specializations": d.specializations or [],
        "highlights": d.highlights or [],
        "tags": d.tags or [],
        "isPopular": d.is_popular,
        "isActive": d.is_active,
    }


@router.get("")
def list_degrees(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    max_installment: Optional[int] = Query(default=None),
    include_inactive: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    seed_default_degrees_if_needed(db)

    query = db.query(DegreeProgram)
    if not include_inactive:
        query = query.filter(DegreeProgram.is_active.is_(True))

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

    items = query.order_by(DegreeProgram.created_at.desc()).all()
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
    creator_uuid = UUID(user_id)
    degree = DegreeProgram(
        created_by=creator_uuid,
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
    db.flush()

    # Notify all users (so student app gets instant notification)
    all_user_ids = [uid for (uid,) in db.query(User.id).all()]
    for target_uid in all_user_ids:
        db.add(
            Notification(
                user_id=target_uid,
                title=f"New Online Degree: {degree.title}",
                message=f"{degree.university} ({degree.duration}) is now open for admissions on RojgarX!",
                notif_type="degree_launch",
                is_read=False,
            )
        )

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


@router.patch("/{degree_id}/toggle")
def toggle_degree_status(
    degree_id: UUID,
    db: Session = Depends(get_db),
):
    deg = db.query(DegreeProgram).filter(DegreeProgram.id == degree_id).first()
    if not deg:
        raise HTTPException(status_code=404, detail="Degree not found")
    deg.is_active = not deg.is_active
    db.commit()
    return {"id": str(deg.id), "is_active": deg.is_active}


@router.delete("/{degree_id}")
def delete_degree_program(
    degree_id: UUID,
    db: Session = Depends(get_db),
):
    deg = db.query(DegreeProgram).filter(DegreeProgram.id == degree_id).first()
    if not deg:
        raise HTTPException(status_code=404, detail="Degree not found")
    db.query(DegreeEnrollment).filter(DegreeEnrollment.degree_id == degree_id).delete()
    db.delete(deg)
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

    student_uuid = UUID(user_id)
    existing = db.query(DegreeEnrollment).filter(
        DegreeEnrollment.degree_id == degree_id,
        DegreeEnrollment.user_id == student_uuid,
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
        user_id=student_uuid,
        status="interested",
        notes=payload.notes,
    )
    db.add(enrollment)
    db.add(
        Notification(
            user_id=student_uuid,
            title="Degree Application Submitted",
            message=f"Your enrollment interest for {degree.title} ({degree.university}) has been sent to the admissions team.",
            notif_type="degree_enrollment",
            is_read=False,
        )
    )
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
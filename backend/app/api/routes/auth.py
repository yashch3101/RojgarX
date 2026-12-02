from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import UUID

import os
import uuid
from fastapi import File, Request, UploadFile

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    generate_otp, 
    hash_otp, 
    verify_otp, 
    create_access_token,
    get_current_user_id,
)

from app.db.database import get_db
from app.models.otp import OTPVerification
from app.models.user import User
from app.services.email_service import send_otp_email
from app.models.profile import Profile

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

def get_next_route(
    onboarding_completed: bool,
) -> str:
    """
    Decide where the user should go after login.
    """

    if onboarding_completed:
        return "home"

    return "onboarding"


@router.post("/send-otp")
def send_otp(
    email: str,
    db: Session = Depends(get_db),
):
    email = email.lower().strip()

    # Basic backend email validation
    import re

    email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"

    if not email:
        raise HTTPException(
            status_code=400,
            detail="Please enter email",
        )

    if not re.match(email_regex, email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email",
        )

    # Generate OTP
    otp = generate_otp()

    # Hash OTP before storing
    otp_hash = hash_otp(otp)

    # Calculate expiry
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=settings.OTP_EXPIRE_MINUTES
    )

    # Save OTP
    otp_record = OTPVerification(
        email=email,
        otp_hash=otp_hash,
        attempts=0,
        expires_at=expires_at,
    )

    db.add(otp_record)
    db.commit()

    # Send real OTP to Gmail
    try:
        send_otp_email(
            recipient_email=email,
            otp=otp,
        )

    except Exception as e:
        # Remove OTP record if email failed
        db.delete(otp_record)
        db.commit()

        print("EMAIL ERROR:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Unable to send OTP. Please try again.",
        )

    return {
        "message": "OTP sent successfully",
        "email": email,
    }

@router.post("/verify-otp")
def verify_otp_endpoint(
    email: str,
    otp: str,
    db: Session = Depends(get_db),
):
    email = email.lower().strip()
    otp = otp.strip()

    now = datetime.now(timezone.utc)

    otp_record = (
        db.query(OTPVerification)
        .filter(
            OTPVerification.email == email,
            OTPVerification.consumed_at.is_(None),
        )
        .order_by(OTPVerification.created_at.desc())
        .first()
    )

    if not otp_record:
        raise HTTPException(
            status_code=400,
            detail="No active OTP found",
        )

    if otp_record.expires_at <= now:
        raise HTTPException(
            status_code=400,
            detail="OTP expired",
        )

    if otp_record.attempts >= 5:
        raise HTTPException(
            status_code=400,
            detail="Too many OTP attempts",
        )

    if not verify_otp(otp, otp_record.otp_hash):
        otp_record.attempts += 1
        db.commit()

        raise HTTPException(
            status_code=400,
            detail="Invalid OTP",
        )

    # Mark OTP as consumed
    otp_record.consumed_at = now

    # --------------------------------------------------
    # Get existing user
    # --------------------------------------------------

    user = (
        db.query(User)
        .filter(User.email == email)
        .first()
    )

    # --------------------------------------------------
    # Create user if first-time login
    # --------------------------------------------------

    if not user:

        user = User(
            email=email,
            is_email_verified=True,
            onboarding_completed=False,
        )

        db.add(user)
        db.flush()

    else:

        user.is_email_verified = True


    # --------------------------------------------------
    # Create canonical profile if it doesn't exist
    # --------------------------------------------------

    profile = (
        db.query(Profile)
        .filter(
            Profile.user_id == user.id
        )
        .first()
    )

    if not profile:

        profile = Profile(
            user_id=user.id,
            email=user.email,
            onboarding_completed=False,
        )

        db.add(profile)


    # --------------------------------------------------
    # Commit
    # --------------------------------------------------

    db.commit()
    db.refresh(user)
    db.refresh(profile)

    # Generate JWT
    access_token = create_access_token(
        str(user.id)
    )

    return {
        "message": "OTP verified successfully",
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "email": user.email,
            "is_email_verified": user.is_email_verified,
            "onboarding_completed": user.onboarding_completed,
        },
        "next_route": get_next_route(
            user.onboarding_completed
        ),
    }

class ProfileUpdatePayload(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None


def _build_me_response(user: User, profile: Optional[Profile]) -> dict:
    raw_name = (
        (profile.full_name if profile and profile.full_name else None)
        or user.email.split("@")[0]
    )
    fallback_avatar = (
        f"https://ui-avatars.com/api/?name={raw_name.replace(' ', '+')}&background=FF6B00&color=fff&rounded=true&bold=true"
    )
    avatar = (
        (profile.profile_photo_url if profile and profile.profile_photo_url else None)
        or fallback_avatar
    )
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": raw_name,
        "avatar_url": avatar,
        "role": getattr(user, "role", "student"),
        "is_email_verified": user.is_email_verified,
        "onboarding_completed": user.onboarding_completed,
        "next_route": get_next_route(user.onboarding_completed),
    }


@router.get("/me")
def get_me(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = UUID(user_id)
    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    profile = db.query(Profile).filter(Profile.user_id == uid).first()
    return _build_me_response(user, profile)


@router.patch("/me")
def update_me(
    payload: ProfileUpdatePayload,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = UUID(user_id)
    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    profile = db.query(Profile).filter(Profile.user_id == uid).first()
    if not profile:
        profile = Profile(user_id=uid, email=user.email)
        db.add(profile)
        db.flush()

    if payload.full_name is not None and payload.full_name.strip():
        profile.full_name = payload.full_name.strip()

    if payload.avatar_url is not None and payload.avatar_url.strip():
        profile.profile_photo_url = payload.avatar_url.strip()

    db.commit()
    db.refresh(user)
    db.refresh(profile)
    return _build_me_response(user, profile)


ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


@router.post("/upload-avatar")
async def upload_avatar(
    request: Request,
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    ext = ALLOWED_IMAGE_TYPES.get((file.content_type or "").lower())
    if not ext:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, or WEBP images are allowed.",
        )

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be under 5MB.")

    os.makedirs("uploads/avatars", exist_ok=True)
    filename = f"{user_id}_{uuid.uuid4().hex[:10]}{ext}"
    filepath = os.path.join("uploads", "avatars", filename)

    with open(filepath, "wb") as f:
        f.write(content)

    base_url = str(request.base_url).rstrip("/")
    photo_url = f"{base_url}/uploads/avatars/{filename}"

    uid = UUID(user_id)
    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    profile = db.query(Profile).filter(Profile.user_id == uid).first()
    if not profile:
        profile = Profile(user_id=uid, email=user.email)
        db.add(profile)
        db.flush()

    profile.profile_photo_url = photo_url
    db.commit()
    db.refresh(user)
    db.refresh(profile)

    return _build_me_response(user, profile)
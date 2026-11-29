from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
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

@router.get("/me")
def get_me(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    return {
        "id": str(user.id),
        "email": user.email,
        "is_email_verified": user.is_email_verified,
        "onboarding_completed": user.onboarding_completed,
        "next_route": get_next_route(
            user.onboarding_completed
        ),
    }
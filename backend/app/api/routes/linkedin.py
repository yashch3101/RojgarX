import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.profile import Profile

from app.services.linkedin.client import (
    build_linkedin_authorization_url,
    exchange_code_for_token,
    fetch_linkedin_userinfo,
    LinkedInAPIError,
)

from app.services.linkedin.state import (
    create_linkedin_state,
    consume_linkedin_state,
)

from app.services.linkedin.persistence import (
    save_linkedin_profile,
)


router = APIRouter(
    prefix="/linkedin",
    tags=["LinkedIn"],
)


@router.get("/connect")
def connect_linkedin(
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    state = create_linkedin_state(
        str(user_id)
    )

    authorization_url = (
        build_linkedin_authorization_url(
            state
        )
    )

    return {
        "authorization_url": authorization_url
    }


@router.get("/callback")
def linkedin_callback(
    code: str,
    state: str,
    db: Session = Depends(get_db),
):
    # --------------------------------------------------
    # 1. Verify OAuth state
    # --------------------------------------------------

    user_id = consume_linkedin_state(state)

    if not user_id:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired LinkedIn OAuth state",
        )

    # --------------------------------------------------
    # 2. Exchange authorization code
    # --------------------------------------------------

    try:
        token_data = exchange_code_for_token(
            code
        )

    except LinkedInAPIError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    access_token = token_data.get(
        "access_token"
    )

    if not access_token:
        raise HTTPException(
            status_code=400,
            detail="LinkedIn access token was not returned",
        )

    # --------------------------------------------------
    # 3. Fetch LinkedIn userinfo
    # --------------------------------------------------

    try:
        linkedin_data = fetch_linkedin_userinfo(
            access_token
        )

    except LinkedInAPIError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    # --------------------------------------------------
    # 4. Find RojgarX profile
    # --------------------------------------------------

    profile = (
        db.query(Profile)
        .filter(
            Profile.user_id
            == uuid.UUID(user_id)
        )
        .first()
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="RojgarX profile not found",
        )

    # --------------------------------------------------
    # 5. Save LinkedIn profile
    # --------------------------------------------------

    linkedin_profile = save_linkedin_profile(
        db=db,
        profile_id=profile.id,
        linkedin_data=linkedin_data,
    )

    # --------------------------------------------------
    # 6. Response
    # --------------------------------------------------

    return {
        "message": "LinkedIn profile connected successfully",
        "linkedin_profile": {
            "id": str(linkedin_profile.id),
            "linkedin_member_id": (
                linkedin_profile.linkedin_member_id
            ),
            "full_name": (
                linkedin_profile.full_name
            ),
            "email": linkedin_profile.email,
            "profile_photo_url": (
                linkedin_profile.profile_photo_url
            ),
            "profile_url": (
                linkedin_profile.profile_url
            ),
        },
    }
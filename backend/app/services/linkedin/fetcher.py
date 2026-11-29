from app.services.linkedin.client import (
    LinkedInAPIError,
    exchange_code_for_token,
    fetch_linkedin_userinfo,
)


def extract_linkedin_profile(
    code: str,
) -> dict:
    """
    Exchange LinkedIn authorization code for an access token
    and fetch the authenticated LinkedIn user's profile data.
    """

    # --------------------------------------------------
    # 1. Exchange authorization code for access token
    # --------------------------------------------------

    token_data = exchange_code_for_token(code)

    access_token = token_data.get("access_token")

    if not access_token:
        raise LinkedInAPIError(
            "LinkedIn did not return an access token"
        )

    # --------------------------------------------------
    # 2. Fetch authenticated user's LinkedIn profile
    # --------------------------------------------------

    userinfo = fetch_linkedin_userinfo(
        access_token
    )

    if not userinfo:
        raise LinkedInAPIError(
            "LinkedIn returned empty profile data"
        )

    # --------------------------------------------------
    # 3. Normalize LinkedIn response
    # --------------------------------------------------

    given_name = userinfo.get("given_name")
    family_name = userinfo.get("family_name")

    full_name_parts = [
        name
        for name in [
            given_name,
            family_name,
        ]
        if name
    ]

    full_name = (
        " ".join(full_name_parts)
        if full_name_parts
        else None
    )

    return {
        "linkedin_member_id": userinfo.get("sub"),

        "first_name": given_name,

        "last_name": family_name,

        "full_name": full_name,

        "email": userinfo.get("email"),

        "profile_photo_url": userinfo.get(
            "picture"
        ),

        "profile_url": None,

        "headline": None,

        "raw_data": userinfo,

        # Keep token data internal for the next layer.
        "access_token": access_token,

        "expires_in": token_data.get(
            "expires_in"
        ),
    }
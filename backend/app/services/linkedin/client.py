import secrets
from urllib.parse import urlencode

import requests

from app.core.config import settings


LINKEDIN_AUTH_URL = (
    "https://www.linkedin.com/oauth/v2/authorization"
)

LINKEDIN_TOKEN_URL = (
    "https://www.linkedin.com/oauth/v2/accessToken"
)

LINKEDIN_USERINFO_URL = (
    "https://api.linkedin.com/v2/userinfo"
)


class LinkedInAPIError(Exception):
    pass


def generate_state() -> str:
    """
    Generate a secure random OAuth state value.
    Used to protect the OAuth flow against CSRF.
    """

    return secrets.token_urlsafe(32)


def build_linkedin_authorization_url(
    state: str,
) -> str:

    params = {
        "response_type": "code",
        "client_id": settings.LINKEDIN_CLIENT_ID,
        "redirect_uri": settings.LINKEDIN_REDIRECT_URI,
        "state": state,
        "scope": "openid profile email",
    }

    return (
        f"{LINKEDIN_AUTH_URL}"
        f"?{urlencode(params)}"
    )


def exchange_code_for_token(
    code: str,
) -> dict:

    response = requests.post(
        LINKEDIN_TOKEN_URL,
        data={
            "grant_type": "authorization_code",
            "code": code,
            "client_id": settings.LINKEDIN_CLIENT_ID,
            "client_secret": settings.LINKEDIN_CLIENT_SECRET,
            "redirect_uri": settings.LINKEDIN_REDIRECT_URI,
        },
        headers={
            "Content-Type": (
                "application/x-www-form-urlencoded"
            ),
        },
        timeout=15,
    )

    if not response.ok:
        raise LinkedInAPIError(
            f"LinkedIn token exchange failed: "
            f"{response.status_code} - "
            f"{response.text}"
        )

    return response.json()


def fetch_linkedin_userinfo(
    access_token: str,
) -> dict:

    response = requests.get(
        LINKEDIN_USERINFO_URL,
        headers={
            "Authorization": (
                f"Bearer {access_token}"
            ),
        },
        timeout=15,
    )

    if response.status_code == 401:
        raise LinkedInAPIError(
            "LinkedIn access token is invalid or expired"
        )

    if not response.ok:
        raise LinkedInAPIError(
            f"LinkedIn API error: "
            f"{response.status_code} - "
            f"{response.text}"
        )

    return response.json()
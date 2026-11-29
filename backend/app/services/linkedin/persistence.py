from sqlalchemy.orm import Session

from app.models.linkedin import LinkedInProfile


def save_linkedin_profile(
    db: Session,
    profile_id,
    linkedin_data: dict,
):
    """
    Save or update LinkedIn profile data
    for an existing RojgarX profile.
    """

    linkedin_profile = (
        db.query(LinkedInProfile)
        .filter(
            LinkedInProfile.profile_id == profile_id
        )
        .first()
    )

    # --------------------------------------------------
    # Extract LinkedIn userinfo
    # --------------------------------------------------

    member_id = linkedin_data.get("sub")

    first_name = linkedin_data.get("given_name")
    last_name = linkedin_data.get("family_name")

    full_name = linkedin_data.get("name")

    headline = linkedin_data.get("headline")

    email = linkedin_data.get("email")

    profile_photo_url = linkedin_data.get("picture")

    # LinkedIn's OpenID userinfo endpoint does not
    # necessarily provide a public profile URL.
    profile_url = linkedin_data.get("profile")

    # --------------------------------------------------
    # Create LinkedIn profile
    # --------------------------------------------------

    if not linkedin_profile:

        linkedin_profile = LinkedInProfile(
            profile_id=profile_id,
            linkedin_member_id=member_id,
            first_name=first_name,
            last_name=last_name,
            full_name=full_name,
            headline=headline,
            email=email,
            profile_photo_url=profile_photo_url,
            profile_url=profile_url,
            raw_data=linkedin_data,
        )

        db.add(linkedin_profile)

    # --------------------------------------------------
    # Update existing LinkedIn profile
    # --------------------------------------------------

    else:

        linkedin_profile.linkedin_member_id = member_id
        linkedin_profile.first_name = first_name
        linkedin_profile.last_name = last_name
        linkedin_profile.full_name = full_name
        linkedin_profile.headline = headline
        linkedin_profile.email = email
        linkedin_profile.profile_photo_url = profile_photo_url
        linkedin_profile.profile_url = profile_url
        linkedin_profile.raw_data = linkedin_data

    db.commit()
    db.refresh(linkedin_profile)

    return linkedin_profile
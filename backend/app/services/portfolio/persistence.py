from sqlalchemy.orm import Session

from app.models.portfolio import PortfolioProfile
from app.services.profile_merger import merge_profile_data


def save_portfolio(
    db: Session,
    profile_id,
    portfolio_url: str,
    extracted_data: dict,
):
    """
    Create or update portfolio data
    for an existing RojgarX profile.
    """

    portfolio = (
        db.query(PortfolioProfile)
        .filter(
            PortfolioProfile.profile_id == profile_id
        )
        .first()
    )

    extracted_name = extracted_data.get("name")
    extracted_headline = extracted_data.get("headline")
    extracted_summary = extracted_data.get("summary")

    if not portfolio:

        portfolio = PortfolioProfile(
            profile_id=profile_id,
            portfolio_url=portfolio_url,
            extracted_name=extracted_name,
            extracted_headline=extracted_headline,
            extracted_summary=extracted_summary,
            extracted_data=extracted_data,
        )

        db.add(portfolio)

    else:

        portfolio.portfolio_url = portfolio_url
        portfolio.extracted_name = extracted_name
        portfolio.extracted_headline = extracted_headline
        portfolio.extracted_summary = extracted_summary
        portfolio.extracted_data = extracted_data

    db.commit()
    db.refresh(portfolio)

    # Merge portfolio information into the
    # unified RojgarX profile.
    merge_profile_data(
        db=db,
        profile_id=profile_id,
        extracted_data=extracted_data,
        source="portfolio",
    )

    db.refresh(portfolio)

    return portfolio
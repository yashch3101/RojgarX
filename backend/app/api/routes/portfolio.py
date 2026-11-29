import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db

from app.models.profile import Profile

from app.schemas.portfolio import (
    PortfolioConnectRequest,
    PortfolioResponse,
)

from app.services.portfolio.persistence import (
    save_portfolio,
)

from app.services.portfolio.fetcher import (
    fetch_portfolio_website,
    PortfolioFetchError,
)

from app.services.portfolio.extractor import (
    extract_portfolio_data,
)


router = APIRouter(
    prefix="/portfolio",
    tags=["Portfolio"],
)


# ============================================================
# CONNECT PORTFOLIO
# ============================================================

@router.post(
    "/connect",
    response_model=PortfolioResponse,
)
def connect_portfolio(
    payload: PortfolioConnectRequest,
    user_id: uuid.UUID = Depends(
        get_current_user_id
    ),
    db: Session = Depends(get_db),
):
    # =========================================================
    # 1. Find RojgarX profile
    # =========================================================

    profile = (
        db.query(Profile)
        .filter(
            Profile.user_id == user_id
        )
        .first()
    )

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="RojgarX profile not found",
        )

    portfolio_url = str(
        payload.portfolio_url
    )

    # =========================================================
    # 2. Fetch portfolio website
    # =========================================================

    try:

        fetched_data = fetch_portfolio_website(
            portfolio_url
        )

    except PortfolioFetchError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    # =========================================================
    # 3. Extract structured information using AI
    # =========================================================

    try:

        extracted_data = extract_portfolio_data(
            fetched_data["text"]
        )

        extracted_data_dict = extracted_data.model_dump(
            mode="json"
        )

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=f"Portfolio extraction failed: {exc}",
        )

    # =========================================================
    # 4. Save everything
    # =========================================================

    try:

        portfolio = save_portfolio(
            db=db,
            profile_id=profile.id,
            portfolio_url=portfolio_url,
            extracted_data=extracted_data_dict,
        )

    except Exception as exc:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"Failed to save portfolio data: {exc}",
        )

    # =========================================================
    # 5. Response
    # =========================================================

    return PortfolioResponse(
        id=str(portfolio.id),
        profile_id=str(
            portfolio.profile_id
        ),
        portfolio_url=portfolio.portfolio_url,

        extracted_name=(
            portfolio.extracted_name
        ),

        extracted_headline=(
            portfolio.extracted_headline
        ),

        extracted_summary=(
            portfolio.extracted_summary
        ),

        extracted_data=(
            portfolio.extracted_data
        ),
    )


# ============================================================
# FETCH PORTFOLIO
# ============================================================

@router.post("/fetch")
def fetch_portfolio(
    payload: PortfolioConnectRequest,
):
    try:
        return fetch_portfolio_website(
            str(payload.portfolio_url)
        )

    except PortfolioFetchError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )


# ============================================================
# EXTRACT PORTFOLIO
# ============================================================

@router.post("/extract")
def extract_portfolio(
    portfolio_url: PortfolioConnectRequest,
):
    try:

        fetched_data = fetch_portfolio_website(
            str(portfolio_url.portfolio_url)
        )

        extracted_data = extract_portfolio_data(
            fetched_data["text"]
        )

        return extracted_data

    except PortfolioFetchError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=str(exc),
        )
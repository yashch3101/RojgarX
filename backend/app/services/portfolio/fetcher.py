import json
from urllib.parse import urljoin

import httpx
from bs4 import BeautifulSoup

from playwright.sync_api import (
    sync_playwright,
    TimeoutError as PlaywrightTimeoutError,
)


class PortfolioFetchError(Exception):
    pass


def fetch_portfolio_website(
    portfolio_url: str,
) -> dict:
    """
    Fetch portfolio website using a real browser
    so JavaScript-rendered websites can be handled.
    """

    try:
        with sync_playwright() as p:

            browser = p.chromium.launch(
                headless=True
            )

            page = browser.new_page(
                user_agent=(
                    "Mozilla/5.0 "
                    "(Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 "
                    "(KHTML, like Gecko) "
                    "Chrome/131.0 Safari/537.36"
                )
            )

            try:

                response = page.goto(
                    portfolio_url,
                    wait_until="networkidle",
                    timeout=30000,
                )

                if response is None:
                    raise PortfolioFetchError(
                        "Portfolio website returned no response"
                    )

                # Give JavaScript challenge time
                page.wait_for_timeout(3000)

                final_url = page.url

                status_code = response.status

                html = page.content()

            except PlaywrightTimeoutError:

                # Even if networkidle times out,
                # we may still have useful page content.
                final_url = page.url
                status_code = (
                    response.status
                    if response
                    else 200
                )
                html = page.content()

            finally:
                browser.close()

    except Exception as exc:

        raise PortfolioFetchError(
            f"Unable to fetch portfolio website: {exc}"
        )

    # -----------------------------------------
    # Parse HTML
    # -----------------------------------------

    soup = BeautifulSoup(
        html,
        "html.parser",
    )

    # -----------------------------------------
    # Remove unnecessary HTML
    # -----------------------------------------

    for element in soup(
        [
            "script",
            "style",
            "noscript",
            "svg",
            "nav",
            "footer",
        ]
    ):
        element.decompose()

    # -----------------------------------------
    # Title
    # -----------------------------------------

    title = None

    if soup.title:
        title = soup.title.get_text(
            strip=True
        )

    # -----------------------------------------
    # Meta description
    # -----------------------------------------

    description = None

    meta_description = soup.find(
        "meta",
        attrs={
            "name": "description"
        },
    )

    if meta_description:
        description = meta_description.get(
            "content"
        )

    # -----------------------------------------
    # Main visible text
    # -----------------------------------------

    text = soup.get_text(
        separator=" ",
        strip=True,
    )

    text = " ".join(
        text.split()
    )

    text = text[:30000]

    # -----------------------------------------
    # JSON-LD
    # -----------------------------------------

    json_ld = []

    for script in soup.find_all(
        "script",
        attrs={
            "type": "application/ld+json"
        },
    ):

        try:

            data = json.loads(
                script.string
                or script.get_text()
            )

            json_ld.append(data)

        except (
            json.JSONDecodeError,
            TypeError,
        ):
            continue

    # -----------------------------------------
    # Links
    # -----------------------------------------

    links = []

    for anchor in soup.find_all(
        "a",
        href=True,
    ):

        href = anchor.get("href")

        if not href:
            continue

        absolute_url = urljoin(
            final_url,
            href,
        )

        link_text = anchor.get_text(
            " ",
            strip=True,
        )

        if link_text:

            links.append(
                {
                    "text": link_text[:200],
                    "url": absolute_url,
                }
            )

    return {
        "url": portfolio_url,
        "final_url": final_url,
        "status_code": status_code,
        "title": title,
        "description": description,
        "text": text,
        "json_ld": json_ld,
        "links": links[:100],
    }
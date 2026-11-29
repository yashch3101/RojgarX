import httpx


GITHUB_API_BASE_URL = "https://api.github.com"


class GitHubAPIError(Exception):
    pass


def get_github_username(github_url: str) -> str:
    """
    Extract GitHub username from a GitHub profile URL.
    """

    url = github_url.rstrip("/")

    parts = url.split("/")

    if len(parts) < 2 or parts[-2] != "github.com":
        raise GitHubAPIError(
            "Invalid GitHub profile URL"
        )

    username = parts[-1]

    if not username:
        raise GitHubAPIError(
            "GitHub username could not be determined"
        )

    return username


def fetch_github_profile(
    github_url: str,
) -> dict:

    username = get_github_username(github_url)

    url = (
        f"{GITHUB_API_BASE_URL}"
        f"/users/{username}"
    )

    response = httpx.get(
        url,
        timeout=10.0,
        headers={
            "Accept": "application/vnd.github+json",
        },
    )

    if response.status_code == 404:
        raise GitHubAPIError(
            "GitHub user not found"
        )

    if response.status_code != 200:
        raise GitHubAPIError(
            f"GitHub API request failed: "
            f"{response.status_code}"
        )

    return response.json()
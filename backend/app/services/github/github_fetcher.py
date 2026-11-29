import requests
from urllib.parse import urlparse


GITHUB_API_BASE = "https://api.github.com"


class GitHubAPIError(Exception):
    pass


def extract_github_username(github_url: str) -> str:
    parsed = urlparse(github_url.rstrip("/"))

    if parsed.netloc.lower() not in {
        "github.com",
        "www.github.com",
    }:
        raise GitHubAPIError(
            "Invalid GitHub profile URL"
        )

    parts = [
        part
        for part in parsed.path.split("/")
        if part
    ]

    if len(parts) != 1:
        raise GitHubAPIError(
            "Invalid GitHub profile URL"
        )

    return parts[0]


def github_request(endpoint: str):
    url = f"{GITHUB_API_BASE}{endpoint}"

    response = requests.get(
        url,
        timeout=15,
        headers={
            "Accept": "application/vnd.github+json",
        },
    )

    if response.status_code == 404:
        raise GitHubAPIError(
            "GitHub user not found"
        )

    if response.status_code == 403:
        raise GitHubAPIError(
            "GitHub API rate limit exceeded"
        )

    if not response.ok:
        raise GitHubAPIError(
            f"GitHub API error: {response.status_code}"
        )

    return response.json()


def fetch_github_profile(
    github_url: str,
):
    username = extract_github_username(
        github_url
    )

    profile_data = github_request(
        f"/users/{username}"
    )

    repositories = github_request(
        f"/users/{username}/repos"
        "?per_page=100"
        "&sort=updated"
    )

    return {
        "username": username,
        "profile": profile_data,
        "repositories": repositories,
    }
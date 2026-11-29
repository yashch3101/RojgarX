from app.core.redis_client import redis_client


STATE_PREFIX = "linkedin:oauth:state:"
STATE_EXPIRE_SECONDS = 600


def create_linkedin_state(user_id: str) -> str:
    import secrets

    state = secrets.token_urlsafe(32)

    redis_client.setex(
        f"{STATE_PREFIX}{state}",
        STATE_EXPIRE_SECONDS,
        user_id,
    )

    return state


def consume_linkedin_state(state: str) -> str | None:
    key = f"{STATE_PREFIX}{state}"

    user_id = redis_client.get(key)

    if not user_id:
        return None

    # OAuth state is one-time use
    redis_client.delete(key)

    return user_id
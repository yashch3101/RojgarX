from typing import List
from uuid import UUID
import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.profile import Profile

router = APIRouter(prefix="/ai-coach", tags=["AI Coach"])


class ChatMessage(BaseModel):
    role: str
    content: str


class CoachChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatMessage] = Field(default_factory=list)


@router.post("/chat")
async def chat_with_coach(
    payload: CoachChatRequest,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    profile = db.query(Profile).filter(Profile.user_id == UUID(user_id)).first()
    student_name = profile.full_name if profile and profile.full_name else "Student"
    headline = profile.headline if profile and profile.headline else ""

    system_prompt = (
        f"You are RojgarX AI Coach, a friendly, sharp career & interview mentor for {student_name}. "
        f"{f'Current headline: {headline}. ' if headline else ''}"
        "Reply naturally to casual greetings (like 'Hello' or 'How are you') in 1-2 friendly sentences—do NOT use numbered lists for greetings.\n"
        "For career, coding, interview, or roadmap questions, give complete, practical answers using these STRICT MOBILE FORMATTING RULES:\n"
        "1. NEVER use Markdown tables (no pipes | or |---|).\n"
        "2. NEVER use HTML tags like <br>.\n"
        "3. Use numbered items (1. **Title**) and bullet points (- Point) ONLY when listing steps, questions, or tips.\n"
        "4. Use **double asterisks** for bold keywords and `backticks` for inline code."
    )

    messages = [{"role": "system", "content": system_prompt}]
    for msg in payload.history[-8:]:
        if msg.role in ("user", "assistant") and msg.content.strip():
            messages.append({"role": msg.role, "content": msg.content.strip()})
    messages.append({"role": "user", "content": payload.message.strip()})

    try:
        async with httpx.AsyncClient(timeout=35.0) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.GROQ_MODEL,
                    "messages": messages,
                    "temperature": 0.6,
                    "max_tokens": 2048,
                },
            )
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=502,
                    detail=f"Groq API error: {resp.text[:200]}",
                )
            data = resp.json()
            reply = data["choices"][0]["message"]["content"].strip()
            return {"reply": reply}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI Coach error: {str(e)}")
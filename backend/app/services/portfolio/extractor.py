import json

from groq import Groq

from app.core.config import settings
from app.schemas.portfolio import PortfolioExtraction


client = Groq(
    api_key=settings.GROQ_API_KEY,
)


class PortfolioExtractionError(Exception):
    pass


def extract_portfolio_data(
    portfolio_text: str,
) -> PortfolioExtraction:

    prompt = f"""
You are a professional profile information extraction system.

Extract structured professional information from the
following portfolio website text.

Return ONLY valid JSON.

Required structure:

{{
    "name": null,
    "headline": null,
    "summary": null,
    "skills": [],
    "projects": [],
    "experience": [],
    "education": [],
    "certifications": [],
    "achievements": []
}}

Rules:

1. Do not invent information.
2. If information is not available, use null or [].
3. Extract only information explicitly present.
4. Keep project descriptions concise.
5. Keep experience information structured.
6. Preserve important technical skills.
7. Return valid JSON only.
8. Do not use markdown.
9. Do not wrap the JSON in ```json or ```.

Portfolio website text:

{portfolio_text}
"""

    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            temperature=0,
        )

        content = response.choices[0].message.content

        if not content:
            raise PortfolioExtractionError(
                "Empty response from AI"
            )

        content = content.strip()

        # Safety: remove markdown code fences
        if content.startswith("```json"):
            content = content[7:]

        if content.startswith("```"):
            content = content[3:]

        if content.endswith("```"):
            content = content[:-3]

        content = content.strip()

        data = json.loads(content)

        # Validate AI output against Pydantic schema
        return PortfolioExtraction.model_validate(data)

    except json.JSONDecodeError as exc:
        raise PortfolioExtractionError(
            f"AI returned invalid JSON: {exc}"
        )

    except PortfolioExtractionError:
        raise

    except Exception as exc:
        raise PortfolioExtractionError(
            f"Portfolio extraction failed: {exc}"
        )
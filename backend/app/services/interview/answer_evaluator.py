import json
from typing import Any

from groq import Groq

from app.core.config import settings


client = Groq(
    api_key=settings.GROQ_API_KEY,
)


class AnswerEvaluationError(Exception):
    pass


def _clean_json_response(
    content: str,
) -> str:

    content = content.strip()

    if content.startswith("```json"):
        content = content[7:]

    elif content.startswith("```"):
        content = content[3:]

    if content.endswith("```"):
        content = content[:-3]

    return content.strip()


def _clamp_score(
    value: Any,
) -> float:

    try:
        value = float(value)
    except (
        TypeError,
        ValueError,
    ):
        return 0.0

    return round(
        max(
            0.0,
            min(
                100.0,
                value,
            ),
        ),
        2,
    )


def _calculate_score(
    category: str,
    correctness: float,
    clarity: float,
    depth: float,
    relevance: float,
    communication: float,
) -> float:

    weights = {

        "technical": {
            "correctness": 0.40,
            "clarity": 0.25,
            "depth": 0.15,
            "relevance": 0.15,
            "communication": 0.05,
        },

        "problem_solving": {
            "correctness": 0.20,
            "clarity": 0.20,
            "depth": 0.30,
            "relevance": 0.20,
            "communication": 0.10,
        },

        "behavioral": {
            "correctness": 0.10,
            "clarity": 0.20,
            "depth": 0.20,
            "relevance": 0.25,
            "communication": 0.25,
        },

        "communication": {
            "correctness": 0.05,
            "clarity": 0.25,
            "depth": 0.15,
            "relevance": 0.20,
            "communication": 0.35,
        },
    }

    weight = weights.get(
        category,
        weights["technical"],
    )

    return round(
        correctness
        * weight["correctness"]
        + clarity
        * weight["clarity"]
        + depth
        * weight["depth"]
        + relevance
        * weight["relevance"]
        + communication
        * weight["communication"],
        2,
    )


EVALUATION_SCHEMA = {
    "type": "object",
    "properties": {
        "correctness_score": {
            "type": "number",
            "minimum": 0,
            "maximum": 100,
        },
        "conceptual_clarity_score": {
            "type": "number",
            "minimum": 0,
            "maximum": 100,
        },
        "depth_score": {
            "type": "number",
            "minimum": 0,
            "maximum": 100,
        },
        "relevance_score": {
            "type": "number",
            "minimum": 0,
            "maximum": 100,
        },
        "communication_score": {
            "type": "number",
            "minimum": 0,
            "maximum": 100,
        },
        "is_correct": {
            "type": "boolean",
        },
        "evaluation": {
            "type": "string",
        },
        "strengths": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
        "weaknesses": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
        "missing_concepts": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
    },
    "required": [
        "correctness_score",
        "conceptual_clarity_score",
        "depth_score",
        "relevance_score",
        "communication_score",
        "is_correct",
        "evaluation",
        "strengths",
        "weaknesses",
        "missing_concepts",
    ],
    "additionalProperties": False,
}


def evaluate_interview_answer(
    question: dict[str, Any],
    transcript: str,
    candidate_context: dict[str, Any] | None = None,
) -> dict[str, Any]:

    if not transcript or not transcript.strip():
        raise AnswerEvaluationError(
            "Candidate answer is empty"
        )

    question_text = question.get(
        "question_text",
        "",
    )

    category = question.get(
        "category",
        "",
    )

    difficulty = question.get(
        "difficulty",
        "medium",
    )

    skill = question.get(
        "skill"
    )

    project = question.get(
        "project"
    )

    expected_concepts = question.get(
        "expected_concepts",
        [],
    )

    prompt = f"""
You are a strict but fair professional
interview evaluator.

Evaluate ONE candidate answer.

QUESTION:
{question_text}

CATEGORY:
{category}

DIFFICULTY:
{difficulty}

RELATED SKILL:
{skill}

RELATED PROJECT:
{project}

EXPECTED CONCEPTS:
{json.dumps(
    expected_concepts,
    ensure_ascii=False,
)}

CANDIDATE ANSWER:
{transcript}

CATEGORY-SPECIFIC RUBRIC:

TECHNICAL:
Focus on correctness, conceptual understanding,
implementation reasoning and technical depth.

PROBLEM SOLVING:
Focus on decomposition, debugging, reasoning,
trade-offs, prioritization and decisions.

BEHAVIORAL:
Focus on ownership, teamwork, adaptability,
conflict handling, learning, actions and outcomes.
Do NOT expect a technically correct answer.

COMMUNICATION:
Focus strongly on clarity, structure,
audience awareness and ability to explain ideas.

GENERAL RULES:

1. Evaluate only what the candidate actually said.

2. Do not invent missing information.

3. Do not give credit for concepts that were not demonstrated.

4. Do not penalize the candidate because they used
different wording from expected concepts.

5. Do not penalize accent.

6. Do not heavily penalize grammar.

7. Do not judge appearance or personality from appearance.

8. An incomplete but fundamentally correct answer
can still receive a good score.

9. A confident answer containing incorrect technical
information must not receive a high correctness score.

10. For behavioral questions, do not use technical
correctness as the main criterion.

11. For communication questions, communication quality
must have significant influence on the score.

Return ONLY the structured JSON.
"""

    try:

        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a strict but fair "
                        "professional interview evaluator."
                    ),
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            temperature=0.0,
            response_format={
                "type": "json_schema",
                "json_schema": {
                    "name": "answer_evaluation",
                    "strict": True,
                    "schema": EVALUATION_SCHEMA,
                },
            },
        )

        content = response.choices[
            0
        ].message.content

        if not content:
            raise AnswerEvaluationError(
                "AI returned empty evaluation"
            )

        data = json.loads(
            _clean_json_response(content)
        )

        correctness = _clamp_score(
            data["correctness_score"]
        )

        clarity = _clamp_score(
            data["conceptual_clarity_score"]
        )

        depth = _clamp_score(
            data["depth_score"]
        )

        relevance = _clamp_score(
            data["relevance_score"]
        )

        communication = _clamp_score(
            data["communication_score"]
        )

        calculated_score = (
            _calculate_score(
                category=category,
                correctness=correctness,
                clarity=clarity,
                depth=depth,
                relevance=relevance,
                communication=communication,
            )
        )

        is_correct = bool(
            data["is_correct"]
        )

        if correctness < 55:
            is_correct = False

        return {
            "score": calculated_score,

            "correctness_score":
                correctness,

            "conceptual_clarity_score":
                clarity,

            "depth_score":
                depth,

            "relevance_score":
                relevance,

            "communication_score":
                communication,

            "is_correct":
                is_correct,

            "evaluation":
                str(
                    data["evaluation"]
                ).strip(),

            "strengths":
                data["strengths"],

            "weaknesses":
                data["weaknesses"],

            "missing_concepts":
                data["missing_concepts"],
        }

    except json.JSONDecodeError as exc:

        raise AnswerEvaluationError(
            f"Invalid evaluator JSON: {exc}"
        )

    except AnswerEvaluationError:
        raise

    except Exception as exc:

        raise AnswerEvaluationError(
            f"Answer evaluation failed: {exc}"
        )
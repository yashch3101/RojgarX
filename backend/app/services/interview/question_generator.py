import json
import re
import time
from typing import Any

from groq import Groq

from app.core.config import settings


# ============================================================
# ERRORS
# ============================================================


class QuestionGenerationError(Exception):
    pass


# ============================================================
# CONSTANTS
# ============================================================


VALID_CATEGORIES = {
    "technical",
    "communication",
    "problem_solving",
    "behavioral",
}


VALID_SCOPES = {
    "project",
    "general",
    "mixed",
}


VALID_DIFFICULTIES = {
    "easy",
    "medium",
    "hard",
}


# Technologies which should never be invented for a project.
COMMON_TECHNOLOGIES = {
    "docker",
    "kubernetes",
    "redis",
    "postgres",
    "postgresql",
    "mysql",
    "sqlite",
    "mongodb",
    "firebase",
    "supabase",
    "aws",
    "azure",
    "gcp",
    "google cloud",
    "fastapi",
    "flask",
    "django",
    "express",
    "node.js",
    "nodejs",
    "node",
    "react",
    "react native",
    "next.js",
    "nextjs",
    "vue",
    "angular",
    "tensorflow",
    "pytorch",
    "opencv",
    "langchain",
    "faiss",
    "pinecone",
    "huggingface",
    "transformers",
    "graphql",
    "kafka",
    "rabbitmq",
    "celery",
    "nginx",
    "vercel",
    "render",
    "railway",
    "razorpay",
    "cloudinary",
}


GENERAL_FUNDAMENTALS = {
    "rest",
    "http",
    "https",
    "api",
    "sql",
    "oop",
    "object oriented programming",
    "data structures",
    "algorithms",
    "database",
    "dbms",
    "operating systems",
    "computer networks",
    "networking",
    "concurrency",
    "authentication",
    "authorization",
}


INVALID_SKILL_VALUES = {
    "technical",
    "communication",
    "behavioral",
    "problem_solving",
}


# ============================================================
# GROQ CLIENT
# ============================================================


def _get_groq_client() -> Groq:
    """
    Create the Groq client only when question generation
    actually needs it.

    This prevents application import-time failures when
    the API key is missing or unavailable.
    """

    api_key = getattr(
        settings,
        "GROQ_API_KEY",
        None,
    )

    if not api_key:
        raise QuestionGenerationError(
            "GROQ_API_KEY is not configured"
        )

    return Groq(
        api_key=api_key,
    )


# ============================================================
# TEXT / NORMALIZATION HELPERS
# ============================================================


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


def _normalize_text(
    value: Any,
) -> str:

    if value is None:
        return ""

    return str(value).strip().lower()


def _normalize_technology(
    value: Any,
) -> str:

    text = _normalize_text(value)

    aliases = {
        "nodejs": "node.js",
        "node js": "node.js",
        "postgres": "postgresql",
        "postgre sql": "postgresql",
        "nextjs": "next.js",
        "reactnative": "react native",
    }

    return aliases.get(
        text,
        text,
    )


def _normalize_items(
    value: Any,
) -> list[str]:
    """
    Normalize candidate technologies / skills.

    Supported:
        ["React", "Node.js"]
        "React, Node.js"
        JSON encoded list
    """

    if value is None:
        return []

    if isinstance(value, list):

        return [
            str(item).strip()
            for item in value
            if str(item).strip()
        ]

    if isinstance(value, tuple):

        return [
            str(item).strip()
            for item in value
            if str(item).strip()
        ]

    if isinstance(value, str):

        text = value.strip()

        if not text:
            return []

        try:

            parsed = json.loads(text)

            if isinstance(parsed, list):

                return [
                    str(item).strip()
                    for item in parsed
                    if str(item).strip()
                ]

        except Exception:
            pass

        return [
            item.strip()
            for item in re.split(
                r"[,;|]",
                text,
            )
            if item.strip()
        ]

    return [
        str(value).strip()
    ]


# ============================================================
# CANDIDATE FACT INDEX
# ============================================================


def _build_fact_index(
    candidate_context: dict[str, Any],
) -> dict[str, Any]:

    if not isinstance(
        candidate_context,
        dict,
    ):
        raise QuestionGenerationError(
            "Candidate context must be an object"
        )

    # --------------------------------------------------------
    # Skills
    # --------------------------------------------------------

    skills = set()

    raw_skills = candidate_context.get(
        "skills",
        [],
    )

    if not isinstance(
        raw_skills,
        list,
    ):
        raw_skills = []

    for skill in raw_skills:

        if not isinstance(
            skill,
            dict,
        ):
            continue

        name = skill.get("name")

        if (
            isinstance(name, str)
            and name.strip()
        ):
            skills.add(
                _normalize_technology(name)
            )

    # --------------------------------------------------------
    # Projects
    # --------------------------------------------------------

    projects = {}

    raw_projects = candidate_context.get(
        "projects",
        [],
    )

    if not isinstance(
        raw_projects,
        list,
    ):
        raw_projects = []

    for project in raw_projects:

        if not isinstance(
            project,
            dict,
        ):
            continue

        name = project.get("name")

        if (
            not isinstance(name, str)
            or not name.strip()
        ):
            continue

        technologies = {
            _normalize_technology(tech)
            for tech in _normalize_items(
                project.get("technologies")
            )
            if str(tech).strip()
        }

        projects[
            _normalize_text(name)
        ] = {
            "name": name.strip(),

            "technologies": technologies,

            "description": (
                project.get("description")
                or ""
            ),
        }

    return {
        "skills": skills,
        "projects": projects,
    }


# ============================================================
# TECHNOLOGY VALIDATION
# ============================================================


def _technology_is_allowed(
    technology: str,
    allowed: set[str],
) -> bool:

    normalized = _normalize_technology(
        technology
    )

    if normalized in allowed:
        return True

    if normalized in GENERAL_FUNDAMENTALS:
        return True

    return False


def _contains_unknown_common_technology(
    question_text: str,
    allowed_technologies: set[str],
) -> str | None:

    text = _normalize_text(
        question_text
    )

    for technology in COMMON_TECHNOLOGIES:

        if technology in text:

            normalized = _normalize_technology(
                technology
            )

            if (
                normalized
                not in allowed_technologies
            ):
                return technology

    return None


# ============================================================
# GENERATED QUESTION VALIDATION
# ============================================================


def _validate_generated_question(
    data: dict[str, Any],
    *,
    category: str,
    question_scope: str,
    target_project: str | None,
    candidate_context: dict[str, Any],
) -> None:

    if not isinstance(
        data,
        dict,
    ):
        raise QuestionGenerationError(
            "Generated response must be an object"
        )

    # --------------------------------------------------------
    # Category
    # --------------------------------------------------------

    if data.get("category") != category:

        raise QuestionGenerationError(
            "Generated category does not match "
            "requested category"
        )

    # --------------------------------------------------------
    # Scope
    # --------------------------------------------------------

    if (
        data.get("question_scope")
        != question_scope
    ):

        raise QuestionGenerationError(
            "Generated question scope does not "
            "match requested scope"
        )

    # --------------------------------------------------------
    # Difficulty
    # --------------------------------------------------------

    difficulty = data.get(
        "difficulty"
    )

    if difficulty not in VALID_DIFFICULTIES:

        raise QuestionGenerationError(
            "Invalid difficulty"
        )

    # --------------------------------------------------------
    # Question text
    # --------------------------------------------------------

    question_text = str(
        data.get(
            "question_text",
            "",
        )
    ).strip()

    if not question_text:

        raise QuestionGenerationError(
            "Question text is empty"
        )

    if question_text.count("?") > 1:

        raise QuestionGenerationError(
            "Generated multiple questions"
        )

    # --------------------------------------------------------
    # Candidate facts
    # --------------------------------------------------------

    fact_index = _build_fact_index(
        candidate_context
    )

    projects = fact_index[
        "projects"
    ]

    skills = fact_index[
        "skills"
    ]

    # --------------------------------------------------------
    # Project field
    # --------------------------------------------------------

    generated_project = data.get(
        "project"
    )

    if isinstance(
        generated_project,
        str,
    ):

        generated_project = (
            generated_project.strip()
        )

        if not generated_project:
            generated_project = None

        data["project"] = (
            generated_project
        )

    # --------------------------------------------------------
    # Project scope
    # --------------------------------------------------------

    if question_scope in {
        "project",
        "mixed",
    }:

        if not target_project:

            raise QuestionGenerationError(
                "Project question requested but "
                "no target project exists"
            )

        if not generated_project:

            raise QuestionGenerationError(
                "Project question must contain "
                "a project"
            )

        if (
            _normalize_text(
                generated_project
            )
            != _normalize_text(
                target_project
            )
        ):

            raise QuestionGenerationError(
                "Generated question referenced "
                "a different project"
            )

        if (
            _normalize_text(
                target_project
            )
            not in projects
        ):

            raise QuestionGenerationError(
                "Generated project does not exist "
                "in candidate profile"
            )

    # --------------------------------------------------------
    # General scope
    # --------------------------------------------------------

    if question_scope == "general":

        if generated_project:

            raise QuestionGenerationError(
                "General question must not "
                "reference a project"
            )

    # --------------------------------------------------------
    # Skill validation
    # --------------------------------------------------------

    generated_skill = data.get(
        "skill"
    )

    if isinstance(
        generated_skill,
        str,
    ):

        generated_skill = (
            generated_skill.strip()
        )

        if not generated_skill:
            generated_skill = None

        data["skill"] = (
            generated_skill
        )

    if generated_skill:

        normalized_skill = (
            _normalize_technology(
                generated_skill
            )
        )

        if (
            normalized_skill
            in INVALID_SKILL_VALUES
        ):

            raise QuestionGenerationError(
                f"Interview category "
                f"'{generated_skill}' "
                "cannot be used as a skill"
            )

        if (
            normalized_skill not in skills
            and normalized_skill
            not in GENERAL_FUNDAMENTALS
        ):

            raise QuestionGenerationError(
                f"Unknown skill referenced: "
                f"{generated_skill}"
            )

    # --------------------------------------------------------
    # Referenced technologies
    # --------------------------------------------------------

    referenced_technologies = (
        data.get(
            "referenced_technologies",
            [],
        )
    )

    if not isinstance(
        referenced_technologies,
        list,
    ):

        raise QuestionGenerationError(
            "referenced_technologies must be a list"
        )

    if question_scope in {
        "project",
        "mixed",
    }:

        project_data = projects.get(
            _normalize_text(
                target_project
            )
        )

        if not project_data:

            raise QuestionGenerationError(
                "Target project could not "
                "be resolved"
            )

        allowed_technologies = (
            project_data[
                "technologies"
            ]
        )

    else:

        allowed_technologies = skills

    for technology in (
        referenced_technologies
    ):

        if not isinstance(
            technology,
            str,
        ):
            raise QuestionGenerationError(
                "Referenced technology must "
                "be a string"
            )

        if not _technology_is_allowed(
            technology,
            allowed_technologies,
        ):

            raise QuestionGenerationError(
                f"Technology '{technology}' "
                "is not verified for this context"
            )

    # --------------------------------------------------------
    # Extra hallucination detector
    # --------------------------------------------------------

    unknown_technology = (
        _contains_unknown_common_technology(
            question_text,
            allowed_technologies,
        )
    )

    if unknown_technology:

        raise QuestionGenerationError(
            "Question contains an "
            "unverified technology: "
            f"{unknown_technology}"
        )

    # --------------------------------------------------------
    # Project grounding
    # --------------------------------------------------------

    grounding_facts = data.get(
        "grounding_facts",
        [],
    )

    if not isinstance(
        grounding_facts,
        list,
    ):

        raise QuestionGenerationError(
            "grounding_facts must be a list"
        )

    if question_scope in {
        "project",
        "mixed",
    }:

        required_project_fact = (
            f"project:{target_project}"
        )

        normalized_grounding = {
            _normalize_text(item)
            for item in grounding_facts
            if isinstance(item, str)
        }

        if (
            _normalize_text(
                required_project_fact
            )
            not in normalized_grounding
        ):

            raise QuestionGenerationError(
                "Project grounding is missing"
            )


# ============================================================
# RELEVANT CANDIDATE CONTEXT
# ============================================================


def _build_relevant_context(
    candidate_context: dict[str, Any],
    *,
    category: str,
    question_scope: str,
    target_project: str | None,
) -> dict[str, Any]:

    if not isinstance(
        candidate_context,
        dict,
    ):
        raise QuestionGenerationError(
            "Candidate context must be an object"
        )

    projects = candidate_context.get(
        "projects",
        [],
    )

    if not isinstance(
        projects,
        list,
    ):
        projects = []

    skills = candidate_context.get(
        "skills",
        [],
    )

    if not isinstance(
        skills,
        list,
    ):
        skills = []

    profile = candidate_context.get(
        "profile",
        {},
    )

    if not isinstance(
        profile,
        dict,
    ):
        profile = {}

    profile_summary = profile.get(
        "summary"
    )

    # --------------------------------------------------------
    # Behavioral
    # --------------------------------------------------------

    if category == "behavioral":

        return {
            "profile_summary": (
                profile_summary
            ),

            "instruction": (
                "Do not assume or name a "
                "specific company, internship, "
                "project, achievement or metric. "
                "Ask a general behavioral question."
            ),
        }

    # --------------------------------------------------------
    # Communication
    # --------------------------------------------------------

    if category == "communication":

        return {
            "profile_summary": (
                profile_summary
            ),

            "projects": [
                {
                    "name": p.get(
                        "name"
                    ),
                    "description": p.get(
                        "description"
                    ),
                }
                for p in projects
                if isinstance(
                    p,
                    dict,
                )
            ],

            "instruction": (
                "You may ask the candidate "
                "to explain one of their actual "
                "projects, but do not invent "
                "project details."
            ),
        }

    # --------------------------------------------------------
    # Problem solving
    # --------------------------------------------------------

    if category == "problem_solving":

        return {
            "skills": skills,

            "instruction": (
                "Create a realistic engineering "
                "scenario. Do not require an "
                "unverified technology."
            ),
        }

    # --------------------------------------------------------
    # Technical project / mixed
    # --------------------------------------------------------

    if question_scope in {
        "project",
        "mixed",
    }:

        selected_project = None

        for project in projects:

            if not isinstance(
                project,
                dict,
            ):
                continue

            project_name = project.get(
                "name"
            )

            if (
                isinstance(
                    project_name,
                    str,
                )
                and _normalize_text(
                    project_name
                )
                == _normalize_text(
                    target_project
                )
            ):

                selected_project = (
                    project
                )

                break

        return {
            "target_project": (
                selected_project
            ),

            "skills": skills,

            "instruction": (
                "Use ONLY facts from "
                "target_project. Never import "
                "a technology from another project."
            ),
        }

    # --------------------------------------------------------
    # General technical
    # --------------------------------------------------------

    return {
        "skills": skills,

        "instruction": (
            "Ask about verified skills or "
            "general fundamental engineering "
            "concepts."
        ),
    }


# ============================================================
# QUESTION JSON SCHEMA
# ============================================================


QUESTION_SCHEMA = {
    "type": "object",

    "properties": {

        "category": {
            "type": "string",
            "enum": [
                "technical",
                "communication",
                "problem_solving",
                "behavioral",
            ],
        },

        "question_scope": {
            "type": "string",
            "enum": [
                "project",
                "general",
                "mixed",
            ],
        },

        "difficulty": {
            "type": "string",
            "enum": [
                "easy",
                "medium",
                "hard",
            ],
        },

        "question_text": {
            "type": "string",
        },

        "skill": {
            "type": [
                "string",
                "null",
            ],
        },

        "project": {
            "type": [
                "string",
                "null",
            ],
        },

        "referenced_technologies": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },

        "expected_concepts": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },

        "generation_reason": {
            "type": "string",
        },

        "grounding_facts": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },

        "is_follow_up": {
            "type": "boolean",
        },
    },

    "required": [
        "category",
        "question_scope",
        "difficulty",
        "question_text",
        "skill",
        "project",
        "referenced_technologies",
        "expected_concepts",
        "generation_reason",
        "grounding_facts",
        "is_follow_up",
    ],

    "additionalProperties": False,
}


# ============================================================
# QUESTION GENERATION
# ============================================================


def generate_interview_question(
    candidate_context: dict[str, Any],
    category: str,
    question_number: int,
    previous_questions: list[str] | None = None,
    is_follow_up: bool = False,
    previous_question: str | None = None,
    previous_answer: str | None = None,
    question_scope: str = "general",
    target_project: str | None = None,
) -> dict[str, Any]:

    # --------------------------------------------------------
    # Input validation
    # --------------------------------------------------------

    if category not in VALID_CATEGORIES:

        raise QuestionGenerationError(
            f"Invalid interview category: "
            f"{category}"
        )

    if question_scope not in VALID_SCOPES:

        raise QuestionGenerationError(
            f"Invalid question scope: "
            f"{question_scope}"
        )

    if not isinstance(
        question_number,
        int,
    ):

        raise QuestionGenerationError(
            "Question number must be an integer"
        )

    if question_number < 1:

        raise QuestionGenerationError(
            "Question number must be greater than zero"
        )

    if not isinstance(
        is_follow_up,
        bool,
    ):

        raise QuestionGenerationError(
            "is_follow_up must be a boolean"
        )

    if not isinstance(
        candidate_context,
        dict,
    ):

        raise QuestionGenerationError(
            "Candidate context must be an object"
        )

    # --------------------------------------------------------
    # Previous questions
    # --------------------------------------------------------

    previous_questions = (
        previous_questions or []
    )

    if not isinstance(
        previous_questions,
        list,
    ):

        raise QuestionGenerationError(
            "previous_questions must be a list"
        )

    previous_questions = [
        str(question).strip()
        for question in previous_questions
        if str(question).strip()
    ]

    # --------------------------------------------------------
    # Relevant context
    # --------------------------------------------------------

    relevant_context = (
        _build_relevant_context(
            candidate_context,
            category=category,
            question_scope=question_scope,
            target_project=target_project,
        )
    )

    context_json = json.dumps(
        relevant_context,
        ensure_ascii=False,
        default=str,
    )

    previous_json = json.dumps(
        previous_questions[-10:],
        ensure_ascii=False,
    )

    # --------------------------------------------------------
    # Follow-up instruction
    # --------------------------------------------------------

    follow_up_instruction = ""

    if is_follow_up:

        follow_up_instruction = f"""
This is a follow-up.

Previous question:
{previous_question}

Candidate answer:
{previous_answer}

The follow-up must directly deepen the candidate's
previous answer without introducing a new unverified
technology or project.
"""

    # --------------------------------------------------------
    # Category instructions
    # --------------------------------------------------------

    category_instruction = ""

    if category == "technical":

        if question_scope == "project":

            category_instruction = """
TECHNICAL — PROJECT QUESTION

Ask specifically about the target project.

You MUST:
- use the exact target project name
- use only technologies explicitly listed for that project
- ask about an actual implementation, design decision,
  trade-off or architecture aspect supported by the project
"""

        elif question_scope == "mixed":

            category_instruction = """
TECHNICAL — PROJECT + CONCEPT QUESTION

Start from the target project and connect it to a
technical concept.

The project-specific portion must use only verified
project facts.

You may test a general concept such as architecture,
trade-offs, API design, data structures, performance,
or security, but do not introduce an unverified technology.
"""

        else:

            category_instruction = """
TECHNICAL — GENERAL QUESTION

Ask a general technical question.

You MUST:
- Do NOT mention any specific candidate project.
- Do NOT reference any project name.
- Use only a verified candidate skill OR a genuine
  general engineering fundamental.
- Do not introduce a named technology that is absent
  from the candidate's skills.
- Set "project" to null.
- Do not use an empty string for "project".
"""

    elif category == "behavioral":

        category_instruction = """
BEHAVIORAL

Ask ONLY about behavior.

Good areas:
- teamwork
- conflict
- ownership
- failure
- learning
- adaptability
- leadership
- handling pressure
- receiving feedback

Do NOT ask implementation details.
Do NOT ask programming questions.
Do NOT invent an internship, company, project,
metric or achievement.

Prefer:
"Tell me about a time when..."
"""

    elif category == "communication":

        category_instruction = """
COMMUNICATION

Evaluate communication quality.

Good questions:
- explain a technical concept simply
- explain a project to a non-technical person
- explain a trade-off
- present an idea clearly

Do not turn the question into a technical
implementation interview.
"""

    elif category == "problem_solving":

        category_instruction = """
PROBLEM SOLVING

Give a realistic engineering scenario.

Evaluate:
- problem decomposition
- debugging
- reasoning
- prioritization
- trade-offs
- decision making

Rules:
- The scenario may be based on the candidate's
  verified technical background.
- Do not invent technologies.
- Do not invent projects.
- Do not use an interview category as a skill.
- "skill" must be a verified candidate skill,
  a genuine general fundamental, or null.
- If no specific skill is required, set "skill" to null.
- Do not set skill to "communication",
  "behavioral", "technical", or "problem_solving".
- Do not turn the problem-solving question into
  a communication question.
"""

    # --------------------------------------------------------
    # Main prompt
    # --------------------------------------------------------

    prompt = f"""
You are a professional AI interviewer.

Generate EXACTLY ONE interview question.

Question number:
{question_number}

Category:
{category}

Required scope:
{question_scope}

Candidate-grounded context:
{context_json}

Previous questions:
{previous_json}

{category_instruction}

{follow_up_instruction}

STRICT GROUNDING RULES:

1. Never invent candidate experience.

2. Never invent:
   - internships
   - companies
   - projects
   - technologies
   - metrics
   - responsibilities
   - achievements

3. A project question may ONLY use facts explicitly
   present in that project's data.

4. A technology used in Project A must NOT be assumed
   to be used in Project B.

5. If Docker is absent from the target project's
   technologies, you MUST NOT ask about Docker.

6. If a project has no verified technology, ask about
   its verified description/design instead.

7. For general technical questions, use verified skills
   or genuine fundamentals.

7A. For GENERAL scope questions:
    - "project" MUST be null.
    - Never return an empty string for "project".
    - Never return any project name.

7B. The "skill" field represents a candidate skill,
    not an interview category.

7C. Never use:
    - technical
    - communication
    - behavioral
    - problem_solving

    as the value of "skill".

7D. If no verified skill is directly relevant,
    set "skill" to null.

8. Behavioral questions must remain behavioral.

9. Communication questions must remain
   communication-focused.

10. Problem-solving questions must test reasoning,
    not just technical recall.

11. Never mention a specific company or internship
    unless it is explicitly present in the supplied context.

12. Do not repeat previous questions.

13. Exactly one question.

14. Return ONLY JSON matching the schema.

For every named technology in the question,
include it in referenced_technologies.

For project questions, grounding_facts MUST contain:
"project:<exact project name>"

For skill-based questions, grounding_facts should contain:
"skill:<exact skill>"

Candidate context is the source of truth.
"""

    # --------------------------------------------------------
    # Groq client
    # --------------------------------------------------------

    groq_client = _get_groq_client()

    # --------------------------------------------------------
    # Retry loop
    # --------------------------------------------------------

    last_error = None

    for attempt in range(3):

        # Small exponential-style backoff between attempts.
        if attempt > 0:
            time.sleep(
                0.5 * attempt
            )

        retry_instruction = ""

        if last_error:

            retry_instruction = f"""

PREVIOUS GENERATION FAILED VALIDATION:

{last_error}

Generate a corrected question.

Do not repeat the validation mistake.
"""

        try:

            response = (
                groq_client
                .chat
                .completions
                .create(
                    model="openai/gpt-oss-20b",

                    messages=[
                        {
                            "role": "system",
                            "content": (
                                "You are a strict interview "
                                "question generator. "
                                "Candidate facts are immutable."
                            ),
                        },

                        {
                            "role": "user",
                            "content": (
                                prompt
                                + retry_instruction
                            ),
                        },
                    ],

                    temperature=0.2,

                    response_format={
                        "type": "json_schema",

                        "json_schema": {
                            "name": (
                                "interview_question"
                            ),

                            "strict": True,

                            "schema": (
                                QUESTION_SCHEMA
                            ),
                        },
                    },
                )
            )

            # ------------------------------------------------
            # Response extraction
            # ------------------------------------------------

            if (
                not response
                or not response.choices
            ):

                raise QuestionGenerationError(
                    "AI returned no choices"
                )

            content = (
                response
                .choices[0]
                .message
                .content
            )

            if not content:

                raise QuestionGenerationError(
                    "AI returned empty response"
                )

            # ------------------------------------------------
            # JSON parsing
            # ------------------------------------------------

            data = json.loads(
                _clean_json_response(
                    content
                )
            )

            # ------------------------------------------------
            # Final validation
            # ------------------------------------------------

            _validate_generated_question(
                data,

                category=category,

                question_scope=(
                    question_scope
                ),

                target_project=(
                    target_project
                ),

                candidate_context=(
                    candidate_context
                ),
            )

            # ------------------------------------------------
            # Normalize output
            # ------------------------------------------------

            data["question_text"] = (
                str(
                    data.get(
                        "question_text",
                        "",
                    )
                ).strip()
            )

            if isinstance(
                data.get("skill"),
                str,
            ):

                data["skill"] = (
                    data["skill"].strip()
                    or None
                )

            if isinstance(
                data.get("project"),
                str,
            ):

                data["project"] = (
                    data["project"].strip()
                    or None
                )

            # Ensure arrays are clean strings.
            data["referenced_technologies"] = [
                str(item).strip()
                for item in data.get(
                    "referenced_technologies",
                    [],
                )
                if str(item).strip()
            ]

            data["expected_concepts"] = [
                str(item).strip()
                for item in data.get(
                    "expected_concepts",
                    [],
                )
                if str(item).strip()
            ]

            data["grounding_facts"] = [
                str(item).strip()
                for item in data.get(
                    "grounding_facts",
                    [],
                )
                if str(item).strip()
            ]

            data["generation_reason"] = (
                str(
                    data.get(
                        "generation_reason",
                        "",
                    )
                ).strip()
            )

            return data

        except QuestionGenerationError as exc:

            last_error = str(exc)

        except json.JSONDecodeError as exc:

            last_error = (
                f"Invalid JSON: {exc}"
            )

        except Exception as exc:

            last_error = (
                f"Generation failed: {exc}"
            )

    # --------------------------------------------------------
    # All retries failed
    # --------------------------------------------------------

    raise QuestionGenerationError(
        "Unable to generate a valid grounded "
        "question after 3 attempts. "
        f"Last error: {last_error}"
    )
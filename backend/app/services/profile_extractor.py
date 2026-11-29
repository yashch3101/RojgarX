import json

from groq import Groq
from pydantic import ValidationError

from app.core.config import settings
from app.schemas.profile import ResumeProfileExtraction


client = Groq(
    api_key=settings.GROQ_API_KEY,
)


def extract_profile_from_resume(
    resume_text: str,
) -> ResumeProfileExtraction:

    prompt = f"""
You are an expert resume information extraction system.

Your task is to extract structured candidate information from the
resume text below.

IMPORTANT RULES:

1. Extract ONLY information explicitly present in the resume.
2. NEVER invent or guess information.
3. If a single-value field is missing, return null.
4. If a list section is missing, return an empty array [].
5. Extract ALL relevant technical and professional skills.
6. Extract ALL projects mentioned in the resume.
7. Extract ALL work experiences mentioned in the resume.
8. Extract ALL education entries.
9. Extract ALL achievements.
10. Extract ALL certifications.
11. Preserve the original factual information as accurately as possible.
12. Return ONLY valid JSON.
13. Do NOT return markdown.
14. Do NOT add explanations.
15. Do NOT add fields other than the fields specified below.

The JSON MUST follow exactly this structure:

{{
    "full_name": null,
    "email": null,
    "phone": null,
    "headline": null,
    "summary": null,
    "location": null,

    "skills": [
        {{
            "skill": "",
            "category": null
        }}
    ],

    "projects": [
        {{
            "name": "",
            "description": null,
            "technologies": null,
            "project_url": null,
            "github_url": null
        }}
    ],

    "experiences": [
        {{
            "company_name": "",
            "job_title": "",
            "location": null,
            "start_date": null,
            "end_date": null,
            "is_current": false,
            "description": null
        }}
    ],

    "education": [
        {{
            "institution_name": null,
            "degree": null,
            "field_of_study": null,
            "start_date": null,
            "end_date": null,
            "grade": null
        }}
    ],

    "achievements": [
        {{
            "title": "",
            "description": null,
            "organization": null,
            "date": null
        }}
    ],

    "certifications": [
        {{
            "name": "",
            "issuing_organization": null,
            "issue_date": null,
            "credential_url": null
        }}
    ]
}}

FIELD RULES:

full_name:
Candidate's complete name.

email:
Candidate's email address.

phone:
Candidate's phone number.

headline:
Use an explicitly written professional headline/profile title if present.
Do NOT copy the summary into headline.

summary:
Use the resume's professional summary/objective/profile summary if present.
Do NOT create a summary if none exists.

location:
Candidate's city/state/country if explicitly present.

skills:
Extract individual skills.
Examples:
Python, Java, React.js, FastAPI, TensorFlow, Docker, SQL.

For category, use a category only when it can be confidently determined,
such as:
Programming Language
Framework
Database
Cloud
AI/ML
DevOps
Tools
Other

If category is unclear, use null.

projects:
Extract every project.
Keep project description and technologies separate when possible.

If the same project appears multiple times in the resume,
extract it only once.

Do not create duplicate project entries.

project_url:
Return only an actual URL explicitly present in the resume.
Do not return labels such as "GitHub", "Live", "Demo", or "Link".

github_url:
Return only an actual GitHub URL explicitly present in the resume.
Do not return "GitHub" as a value.

If only the word "GitHub" or "Live" is present without a URL,
return null.

experiences:
Extract every job, internship, or professional experience.

If the same work experience appears multiple times,
extract it only once.

education:
Extract every education entry explicitly mentioned.

An education entry MUST have an explicitly identified
institution/university/college name.

If an education entry does not contain an institution name,
DO NOT include that entry in the education array.

Never invent an institution name.

If no valid education entry exists, return:
"education": []

achievements:
Extract awards, hackathon positions, publications, competitions,
or other explicitly mentioned achievements.

certifications:
Extract certifications ONLY when the resume clearly identifies
an actual certification, certificate, credential, or course completion.

Do NOT treat generic words such as:
"Certificate",
"Certification",
"Certifications",
"Credential"

as a certification name by themselves.

A valid certification should have a meaningful name,
such as a course/certification title.

If no actual certification is clearly mentioned, return [].

Never invent certification names.

If a section does not exist, return [].

RESUME:

---------------- BEGIN RESUME ----------------

{resume_text}

----------------- END RESUME -----------------
"""

    response = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are an expert resume extraction system. "
                    "Return only valid JSON matching the requested structure."
                ),
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        temperature=0,
        response_format={
            "type": "json_object",
        },
    )

    content = response.choices[0].message.content

    if not content:
        raise ValueError(
            "Groq returned an empty response"
        )

    try:
        data = json.loads(content)

    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Groq returned invalid JSON: {content}"
        ) from exc

    try:
        if isinstance(data.get("education"), list):
            data["education"] = [
                education
                for education in data["education"]
                if isinstance(education, dict)
                and education.get("institution_name")
            ]

        return ResumeProfileExtraction.model_validate(data)

    except ValidationError as exc:
        raise ValueError(
            f"Extracted profile failed validation: {exc}"
        ) from exc
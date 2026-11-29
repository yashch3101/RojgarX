# RojgarX

RojgarX is an AI-assisted job discovery and interview preparation platform built with React Native (Expo), FastAPI, PostgreSQL, and Groq AI services. It combines multi-source candidate profiling, skill-based job matching, and proctored AI interviews into a unified mobile application.

## Key Features

- **Authentication:** Email OTP verification with JWT Bearer token authentication.
- **Multi-Source Profile Building:** Extracts and merges structured data (skills, projects, experience, education, certifications, and achievements) from resumes (PDF, DOC, DOCX), GitHub, LinkedIn OAuth, and portfolio websites into a canonical profile.
- **Jobs & Matching:** Skill-ranked job recommendations (`/jobs/recommended`), keyword search, category/work-mode filtering (`All`, `For You`, `Remote`, `On-site`, `hybrid`), and saved job bookmarking.
- **AI Interview & Integrity Monitoring:** Session management, speech-to-text transcription, AI answer evaluation, score breakdowns, interview history, and camera, microphone, focus, and face-integrity event tracking.

## Tech Stack

- **Frontend:** React Native, Expo, TypeScript, React Navigation, Axios, AsyncStorage, TanStack Query, Zustand, NativeWind, Expo Camera, Expo Audio, React Native Vision Camera.
- **Backend:** Python, FastAPI, SQLAlchemy, PostgreSQL, Pydantic, JWT, Groq APIs, SMTP email service, Redis client.
- **Tooling:** Docker Compose, PostgreSQL 16, Uvicorn, Alembic, npm, Expo CLI.

## Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/routes/       # auth, jobs, interview, resume, profile, github, linkedin, portfolio, health
│   │   ├── core/             # config, security, redis_client
│   │   ├── db/               # database engine and session setup
│   │   ├── models/           # SQLAlchemy models (users, profiles, skills, jobs, interviews, etc.)
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/         # profile merging, extraction, resume/social/speech/interview services
│   │   ├── storage/resumes/  # uploaded resume storage
│   │   └── main.py           # FastAPI app and router registration
│   ├── docker-compose.yml  # PostgreSQL service configuration
│   ├── requirements.txt
│   └── seed_jobs.py        # Idempotent sample job seeder
└── frontend/
    ├── src/
    │   ├── components/     # SearchAndFilter, RecommendedJobs, integrity & nav components
    │   ├── screens/        # Auth, onboarding, profile, jobs, interview, freelance, and degree screens
    │   └── services/api.ts # Axios instance with JWT interceptor and API clients
    ├── App.tsx
    ├── app.json
    └── package.json
```

## Core Workflows

1. **Auth & Session:** User requests an email OTP (`/auth/send-otp`), verifies it (`/auth/verify-otp`) to receive a JWT (60-minute expiry), and stores it in `AsyncStorage` for automatic `Authorization: Bearer <token>` headers.
2. **Profile Sync:** Resumes (up to 5 MB) and connected GitHub, LinkedIn, and portfolio sources are parsed and merged into canonical profile records.
3. **Job Recommendations:** `/jobs/recommended` compares candidate profile skills against active job requirements to compute match percentages, matched/missing skills, and save status for `HomeScreen`.
4. **AI Interviews:** Sessions track questions, audio transcription (`/interview/transcribe`), answer evaluation, integrity penalties/warnings, final scores, and session history.

## Local Setup

### 1. Start PostgreSQL

```bash
cd backend
docker compose up -d
```

Default Docker Compose PostgreSQL settings: host `localhost`, port `5434`, database `rojgarx`, user `rojgarx_user`, password `rojgarx_password`.

### 2. Configure & Run Backend

Create `backend/.env` with your `DATABASE_URL`, `JWT_SECRET_KEY`, `GROQ_API_KEY`, `GROQ_MODEL`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI`, `REDIS_URL`, and `SMTP_*` settings.

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1 | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
python seed_jobs.py
```

API docs and health checks are available at `http://localhost:8000/docs` and `http://localhost:8000/health`.

### 3. Configure & Run Frontend

Set `API_BASE_URL` in `frontend/src/services/api.ts` to your backend URL (use your machine's LAN IP when testing on a physical Android device over HTTP).

```bash
cd frontend
npm install
npm start
```

Use `npm run android`, `npm run ios`, or `npm run web` as needed. A development build is recommended for camera, audio, and face-detection features.

## API Overview

- **Auth & Health:** `POST /auth/send-otp`, `POST /auth/verify-otp`, `GET /auth/me`, `GET /`, `GET /health`
- **Profile & Sources:** `POST /resume/upload`, `POST /profile/extract-from-resume`, `PATCH /profile/social-links`, `POST /profile/sync`, `GET /profile/me`, `POST /profile/connect-github`, `GET /linkedin/connect`, `GET /linkedin/callback`, `POST /portfolio/connect`, `POST /portfolio/fetch`, `POST /portfolio/extract`
- **Jobs:** `GET /jobs`, `GET /jobs/recommended`, `GET /jobs/{job_id}`, `POST /jobs/{job_id}/save`, `DELETE /jobs/{job_id}/save`, `GET /jobs/saved/list`
- **Interviews:** `POST /interview/start`, `GET /interview/{session_id}/current-question`, `POST /interview/{session_id}/answer`, `POST /interview/{session_id}/next-question`, `POST /interview/{session_id}/complete`, `GET /interview/{session_id}/result`, `GET /interview/history/all`, `POST /interview/transcribe`, `POST /interview/{session_id}/integrity-event`

## Roadmap

- **Freelance & Degree Modules:** Backend APIs and full data integration for the existing `FreelanceScreen` and `DegreeScreen` tabs.
- **Employer / HR Portal:** Recruiter onboarding, job publishing, candidate filtering, and hiring pipelines.
- **Production Hardening:** Environment-driven frontend base URL, strict CORS origins, Alembic migrations, automated tests, rate limiting, and cloud object storage.
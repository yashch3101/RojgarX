<div align="center">

# RojgarX

**Learn Today, Lead Tomorrow.**

*Unified Career Discovery, Freelance Marketplace, AI Interview Preparation, and Online University Admissions Platform*

<p>
  <img src="https://img.shields.io/badge/Milestone-80%25%20MVP%20Complete-FF6B00?style=for-the-badge" alt="MVP Status" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Mobile-React%20Native%20%2B%20Expo-0E1629?style=for-the-badge&logo=expo&logoColor=white" alt="React Native Expo" />
  <img src="https://img.shields.io/badge/Web%20Portal-React%20%2B%20Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="React Vite" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL%2016-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

[Overview](#overview) • [System Architecture](#system-architecture) • [Core Modules](#core-modules) • [Tech Stack](#technology-stack) • [API Reference](#api-endpoints-overview) • [Local Setup](#local-setup-and-installation) • [Roadmap](#roadmap-to-v10)

</div>

---

## Overview

Students and early-career professionals typically juggle fragmented tools to build profiles, search for jobs, bid on freelance projects, practice technical interviews, and compare accredited online degrees. Simultaneously, recruiters and university admissions teams lack a single pipeline to source verified talent and convert enrollment interest.

**RojgarX** consolidates both sides of the ecosystem into a single monorepo backed by a shared REST API:

| Surface | Target Audience | Primary Role |
| :--- | :--- | :--- |
| **Student Mobile App** (`frontend/`) | Students & Job Seekers | Profile extraction, job discovery, freelance bidding, AI mock interviews, and side-by-side university degree comparison. |
| **HR & Admissions Portal** (`hr-portal/`) | Recruiters & Admissions Teams | Talent search, job and project publishing, proposal review, degree catalog management, and WhatsApp-enabled enrollment CRM. |
| **Core REST API** (`backend/`) | Shared Infrastructure | Unified OTP/JWT authentication, AI evaluation pipelines, PostgreSQL persistence, and cross-client notifications. |

> **Current Build Status:** **~80% MVP Complete.** End-to-end workflows across authentication, jobs, freelance contracts, degree publishing, enrollment leads, and AI interview evaluation are operational. Remaining work focuses on production hardening, automated test coverage, and release builds.

---

## System Architecture

```text
+-----------------------------------+       +-----------------------------------+
|      Student Mobile App           |       |     HR & Admissions Web Portal    |
|   (React Native / Expo / TS)      |       |       (React / Vite / Tailwind)   |
+-----------------+-----------------+       +-----------------+-----------------+
                  |                                           |
                  +---------------------+---------------------+
                                        |
                                        v  REST / JSON (JWT Bearer)
                  +-------------------------------------------+
                  |           FastAPI Backend (Python)        |
                  |  Auth • Jobs • Freelance • Degrees • HR   |
                  +--+------------------+------------------+--+
                     |                  |                  |
                     v                  v                  v
            +----------------+ +----------------+ +-----------------+
            | PostgreSQL 16  | |     Redis      | |  Groq AI &      |
            | (SQLAlchemy)   | | (Cache/State)  | |  Whisper STT    |
            +----------------+ +----------------+ +-----------------+
```

### Repository Structure

```text
RojgarX/
├── backend/
│   ├── app/
│   │   ├── api/routes/       # Modular routers (auth, jobs, freelance, degrees, hr, interview, etc.)
│   │   ├── core/             # Configuration settings, JWT/OTP security, Redis client
│   │   ├── db/               # SQLAlchemy engine and session management
│   │   ├── models/           # Relational database models
│   │   ├── schemas/          # Pydantic request/response validation schemas
│   │   ├── services/         # SMTP email, resume parsing, GitHub/LinkedIn sync, AI interview engine
│   │   └── main.py           # FastAPI application entrypoint and router registration
│   ├── storage/resumes/      # Local runtime directory for uploaded resumes
│   ├── docker-compose.yml    # PostgreSQL 16 container configuration
│   ├── requirements.txt      # Python dependencies
│   └── seed_jobs.py          # Optional database seeder for sample job listings
├── frontend/
│   ├── src/
│   │   ├── components/       # Shared mobile UI components
│   │   ├── screens/          # Feature screens (Jobs, Freelance, Degrees, Compare, AI Interview)
│   │   └── services/         # Axios API client and Expo push-notification helpers
│   ├── android/              # Native Android project configuration
│   ├── assets/               # App icons, splash screens, and static media
│   ├── App.tsx               # Root navigation stack and tab setup
│   ├── app.json              # Expo configuration
│   └── package.json
└── hr-portal/
    ├── public/               # Static web assets
    ├── src/
    │   ├── services/         # HR portal Axios API client
    │   ├── App.jsx           # Dashboard views, modals, and CRM state management
    │   └── main.jsx          # React DOM mount point
    ├── vite.config.js
    └── package.json
```

---

## Core Modules

### 1. Student Mobile Application (`frontend/`)

- **Passwordless Onboarding & Profile Sync:** Email OTP verification, automated resume parsing, and profile enrichment via GitHub, LinkedIn, and portfolio links.
- **Jobs & Hiring Feed:** Personalized job recommendations, keyword search, multi-criteria filtering, bookmarking, and direct external apply flows.
- **Freelance Marketplace:** Browse and sort client projects, submit bids, bookmark listings, track active contracts, and submit work deliverables.
- **Online Degree Discovery:** Browse UGC-entitled university programs with transparent per-semester fees, total fee breakdowns, EMI options, eligibility, and specializations.
- **Side-by-Side University Comparison:** Select up to three degree programs to compare fees, duration, level, and academic highlights side by side.
- **Smart Filters & Enrollment Tracking:** Filter programs by stream (`B.Tech`, `MBA`, `BCA`, `BBA`, `MCA`, `M.Tech`, `Diploma`), degree level (`UG` / `PG`), and maximum installment budget, with real-time tracking under **My Enrollments**.
- **AI Interview Coach:** Role-aware question generation, audio transcription via Groq Whisper, automated answer scoring, session history, and integrity monitoring.
- **Real-Time Notifications & Refresh:** In-app notification center with read/read-all controls, Expo push-token registration, and pull-to-refresh across data feeds.

### 2. HR & Admissions Web Portal (`hr-portal/`)

- **Role-Validated OTP Authentication:** Shared email OTP login restricted to verified HR/admissions accounts.
- **Executive Overview:** Real-time metrics covering registered students, active jobs, freelance projects, proposals, published degrees, and enrollment leads.
- **Student Talent Directory:** Searchable candidate pool with skill-based filtering.
- **Jobs & Freelance Management:** Publish and toggle job visibility; create freelance projects, evaluate proposals, update statuses, and record payout references.
- **Degree Catalog Controls:** Publish university programs, toggle `Active` / `Paused` visibility, and remove outdated listings.
- **Enrollment Lead CRM:** Manage student degree inquiries across the pipeline (`Interested` → `Applied` → `Enrolled` / `Rejected`) with one-click WhatsApp outreach.

### 3. Backend REST API (`backend/`)

- **Unified API Layer:** Stateless JWT authentication serving both mobile and web clients.
- **Automated Seeding & Broadcasts:** Populates default university degrees on empty databases and dispatches notification records on new degree launches and enrollment actions.
- **AI & External Integrations:** Connects Groq LLMs, Groq Whisper speech-to-text, SMTP OTP delivery, GitHub profile sync, and LinkedIn OAuth.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile Client** | React Native, Expo, TypeScript, React Navigation, NativeWind, Axios, AsyncStorage |
| **Web Portal** | React, Vite, JavaScript, Tailwind CSS, Axios, Lucide React |
| **Backend API** | Python 3.10+, FastAPI, Uvicorn, Pydantic, SQLAlchemy |
| **Data & Caching** | PostgreSQL 16 (`psycopg`), Redis |
| **Auth & Security** | JWT Bearer Tokens, SMTP Email OTP |
| **AI & Media** | Groq API, Groq Whisper Transcription, Expo Audio, Expo Camera, Vision Camera |
| **Integrations** | Expo Notifications, LinkedIn OAuth, GitHub API, Resume & Portfolio Parsers |
| **Infrastructure** | Docker Compose |

---

## API Endpoints Overview

Base URL: `http://localhost:8000` | Interactive Swagger UI: `http://localhost:8000/docs`

<details open>
<summary><strong>Click to expand / collapse endpoint groups</strong></summary>

<br />

| Domain | Endpoints | Description |
| :--- | :--- | :--- |
| **Health** | `GET /`, `GET /health` | Service liveness and status checks |
| **Auth** | `POST /auth/send-otp`, `POST /auth/verify-otp`, `GET /auth/me` | Email OTP dispatch, verification, and session profile |
| **Profile & Resume** | `POST /resume/upload`, `POST /profile/extract-from-resume`, `PATCH /profile/social-links`, `POST /profile/sync`, `GET /profile/me` | Resume upload, structured extraction, and profile sync |
| **Social & Portfolio** | `POST /profile/connect-github`, `GET /linkedin/connect`, `GET /linkedin/callback`, `POST /portfolio/connect`, `POST /portfolio/fetch`, `POST /portfolio/extract` | External developer and professional profile integrations |
| **AI Interview** | `POST /interview/start`, `GET /interview/{session_id}/current-question`, `POST /interview/{session_id}/answer`, `POST /interview/{session_id}/next-question`, `POST /interview/{session_id}/integrity-event`, `POST /interview/{session_id}/complete`, `GET /interview/{session_id}/result`, `GET /interview/history/all`, `POST /interview/transcribe` | End-to-end AI interview lifecycle and speech transcription |
| **Jobs** | `GET /jobs`, `GET /jobs/recommended`, `GET /jobs/{job_id}`, `POST /jobs/{job_id}/save`, `DELETE /jobs/{job_id}/save`, `GET /jobs/saved/list` | Job discovery, recommendations, and saved listings |
| **Freelance** | `GET /freelance/projects`, `POST /freelance/projects`, `POST /freelance/projects/{project_id}/apply`, `POST /freelance/projects/{project_id}/bookmark`, `GET /freelance/my-work`, `GET /freelance/my-contracts`, `POST /freelance/proposals/{proposal_id}/deliver` | Project listings, proposals, bookmarks, and delivery tracking |
| **Degrees** | `GET /degrees`, `GET /degrees/{degree_id}`, `POST /degrees`, `PATCH /degrees/{degree_id}`, `PATCH /degrees/{degree_id}/toggle`, `DELETE /degrees/{degree_id}`, `POST /degrees/{degree_id}/enroll`, `GET /degrees/enrollments/me` | Degree catalog CRUD, visibility toggles, and student enrollments |
| **Notifications** | `POST /notifications/register-token`, `GET /notifications`, `PATCH /notifications/{notification_id}/read`, `POST /notifications/read-all` | Push token registration and in-app notification state |
| **HR Portal** | `GET /hr/dashboard`, `GET /hr/students`, `GET /hr/jobs`, `POST /hr/jobs`, `PATCH /hr/jobs/{job_id}/toggle`, `GET /hr/freelance-projects`, `POST /hr/freelance-projects`, `GET /hr/freelance-proposals`, `PATCH /hr/freelance-proposals/{proposal_id}/status`, `POST /hr/freelance-proposals/{proposal_id}/complete-payout`, `GET /hr/degree-enrollments`, `PATCH /hr/degree-enrollments/{enrollment_id}/status` | Recruiter and admissions management endpoints |

</details>

---

## Local Setup and Installation

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and **npm**
- **Docker Desktop** with Docker Compose (for PostgreSQL)
- **Redis** instance (local or hosted)
- **Groq API Key** and **SMTP Credentials** (for AI interviews and OTP emails)

### 1. Start PostgreSQL

```bash
cd backend
docker compose up -d postgres
```

> PostgreSQL runs on host port **`5434`** with database name **`rojgarx`**. Ensure Redis is running separately on the host/port configured in `REDIS_URL`.

### 2. Configure and Run the Backend

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` (never commit real secrets to version control):

```dotenv
APP_NAME=RojgarX API
APP_ENV=development

DATABASE_URL=postgresql+psycopg://rojgarx_user:your_local_password@localhost:5434/rojgarx
REDIS_URL=redis://localhost:6379/0

JWT_SECRET_KEY=replace_with_a_strong_random_secret
JWT_ALGORITHM=HS256

GROQ_API_KEY=replace_with_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b

LINKEDIN_CLIENT_ID=replace_with_linkedin_client_id
LINKEDIN_CLIENT_SECRET=replace_with_linkedin_client_secret
LINKEDIN_REDIRECT_URI=[http://127.0.0.1:8000/linkedin/callback](http://127.0.0.1:8000/linkedin/callback)

OTP_EXPIRE_MINUTES=5
OTP_LENGTH=6

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=replace_with_sender_email
SMTP_PASSWORD=replace_with_smtp_app_password
```

Launch the FastAPI server (tables and default degrees are initialized automatically on startup):

```bash
uvicorn app.main:app --reload
```

Optional: seed sample job listings:

```bash
python seed_jobs.py
```

### 3. Run the HR & Admissions Portal

```bash
cd hr-portal
npm install
```

Create `hr-portal/.env.local` if pointing to a custom backend host:

```dotenv
VITE_API_URL=[http://127.0.0.1:8000](http://127.0.0.1:8000)
```

Start the Vite development server:

```bash
npm run dev
```

### 4. Run the Student Mobile App

```bash
cd frontend
npm install
```

Update the API base URL in `frontend/src/services/api.ts` to match your backend address (use your machine's LAN IP when testing on a physical device, or `10.0.2.2` on an Android emulator), then start Expo:

```bash
npx expo start
```

---

## Roadmap to v1.0

### Completed (80% MVP)

- [x] FastAPI backend architecture with SQLAlchemy models and PostgreSQL persistence
- [x] Passwordless email OTP authentication and JWT session management
- [x] Student onboarding, resume upload, and automated profile extraction
- [x] Job feed, personalized recommendations, search/filters, and saved jobs
- [x] Freelance project marketplace, bidding, bookmarking, and deliverable submission
- [x] Online degree catalog, detail views, budget/level filters, and 3-university side-by-side comparison
- [x] Student enrollment interest flow with real-time tracking in **My Enrollments**
- [x] HR portal dashboard, talent directory, job publishing, and freelance proposal management
- [x] HR degree publishing (`Active` / `Paused` / `Delete`) and WhatsApp-integrated enrollment CRM
- [x] In-app notification center, broadcast alerts, and Expo push-token registration
- [x] AI mock interview sessions, speech-to-text transcription, answer evaluation, and integrity monitoring

### Remaining Work (20% to Production v1.0)

- [ ] **Security & Secrets Hygiene:** Rotate development credentials, scrub tracked config files, and enforce strict CORS rules
- [ ] **Database & Caching Ops:** Add Alembic schema migrations and include Redis in `docker-compose.yml`
- [ ] **Testing & CI/CD:** Add automated unit/integration tests for backend routes and CI build checks for `frontend` and `hr-portal`
- [ ] **Push Notification Delivery:** Wire server-side Expo push dispatch with deep linking to specific jobs, interviews, and degrees
- [ ] **Feature Completion:** Connect the student job-preferences screen, replace scheduled interview placeholders with live scheduling, and finalize LinkedIn resume import
- [ ] **Storage & Payments:** Migrate resume uploads to cloud object storage (S3/R2) with file validation and integrate a payment gateway for freelance escrow/payouts
- [ ] **Release Readiness:** Complete offline/error-state polish, legal pages (Privacy Policy & Terms), and signed Android/iOS production builds

---

<div align="center">

**RojgarX** — *Learn Today, Lead Tomorrow.*

</div>
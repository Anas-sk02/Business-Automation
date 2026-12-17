# SignalForge AI

Multi-service local B2B lead intelligence, technical & marketing audit, and human-in-the-loop WhatsApp outreach platform.

SignalForge AI helps freelancers, digital agencies, and B2B growth teams discover local SMB prospects, filter out unreachable numbers before outreach, audit each business's digital & marketing footprint with headless Playwright, generate evidence-grounded outreach drafts in the user's preferred language and tone, and manage replies in a real-time WhatsApp inbox and Kanban sales pipeline.

---

## Core Capabilities

- **WhatsApp-First Lead Qualification & Reachability Filtering**
  - Parses and validates phone numbers with `phonenumbers`, separating mobile numbers from landline/fixed-line numbers so unreachable landlines can be filtered out instead of polluting active outreach lists.
  - Verifies WhatsApp account existence via WAHA (`check-exists`) when connected, tagging leads as reachable/unreachable and recording `phone_type` (`mobile`, `landline`, `voip`, `unknown`).
- **8 Multi-Service Playbooks + Custom Pitch Goal**
  - Campaigns are not locked to web development pitches. Choose from 8 built-in playbooks (`website_build`, `performance_ads`, `creative_design`, `video_reels`, `social_media`, `gmb_growth`, `automation_chatbot`, `custom_outreach`) plus a `custom_pitch_goal` override.
  - Offer-aware `ScoringService` and Playwright audit signal detection check marketing & conversion signals (`has_meta_pixel`, `has_google_tag`, `has_video_content`, `has_whatsapp_widget`) alongside site performance, SSL, viewport, and SEO metadata.
- **Outreach Language & Tone Selector**
  - Generate AI outreach drafts grounded strictly in verified audit evidence, tailored to three tones: **Conversational English** (`conversational_english`), **Friendly Hinglish** (`friendly_hinglish`), and **Hindi** (`hindi`).
- **Bulk Outreach Queue & Anti-Ban Staggered Dispatch**
  - Generate drafts across eligible campaign leads (`POST /api/campaigns/{id}/generate-drafts`), review and edit drafts in `OutreachQueue` (`GET /api/campaigns/{id}/outreach-queue`, `POST /api/campaigns/{id}/outreach-queue/approve`), and dispatch approved messages with staggered delays (20–45s intervals), quiet-hours enforcement (`21:00`–`09:00`), daily send cap (`50/day` default), and opt-out suppression.
- **Real-Time SSE Updates & Unified WhatsApp Inbox (`/inbox`)**
  - Tenant-isolated in-process SSE `EventBus` (`GET /api/events/stream`) pushes live WAHA session status, inbound messages, and delivery/read acknowledgements (`message.ack`) to the header status badge, lead chat (`WhatsAppChat`), and unified `/inbox` two-pane workspace without full-page reloads.
- **Pipeline, Follow-Ups, Tasks & Analytics**
  - Kanban sales pipeline (`/pipeline`), automated hourly follow-up scheduling (`APScheduler`), task management (`/tasks`), reply classification (`interested`, `not_interested`, `question`, `opt_out`), and conversion funnel/KPI analytics (`/analytics`).

---

## Architecture

```mermaid
flowchart LR
    UI["Next.js 16 App Router (Vercel)"] -->|REST + JWT + SSE| API["FastAPI Backend + EventBus (workers=1)"]
    API -->|Auth & PostgreSQL| DB["Supabase (Postgres + Auth)"]
    API -->|Headless Browser Audit| PW["Playwright Chromium"]
    API -->|Lead Discovery| DISC["Geoapify / Google Places API"]
    API -->|Drafting & Reply Analysis| AI["Gemini / Claude"]
    API <-->|QR Auth, Send, Check-Exists & Webhooks| WAHA["WAHA (devlikeapro/waha) / Twilio"]
    SCH["APScheduler (In-Process)"] --> API
```

> **Single-Worker Note:** `backend/main.py` runs with `workers=1` because `APScheduler` and the in-process SSE `EventBus` (`backend/services/events.py`) hold per-process state for MVP deployment simplicity.

---

## Tech Stack

- **Frontend:** Next.js `16.5.1` (App Router), React `19.3.0`, TypeScript `^5`, Tailwind CSS `^4`, `@base-ui/react`, `lucide-react`, `next-themes`, `@supabase/ssr`, `@supabase/supabase-js`
- **Backend:** Python 3.11+, FastAPI `>=0.115.0`, Uvicorn `>=0.30.0`, Pydantic `>=2.9.0`, Pydantic Settings `>=2.5.0`, APScheduler `>=3.10.0`, Playwright `>=1.40.0`, `phonenumbers >=8.13.0`, `httpx >=0.27.0`
- **Database & Auth:** Supabase (`supabase >=2.9.0`, PostgreSQL + Supabase Auth + RLS)
- **Providers:**
  - **Discovery:** Geoapify (`geoapify`, default) or Google Places API New (`google_places`)
  - **AI:** Google Gemini (`gemini-2.5-flash` default) or Anthropic Claude (`claude`)
  - **WhatsApp:** WAHA (`waha`, `devlikeapro/waha` multi-session Docker) or Twilio (`twilio`)

---

## Project Structure

```text
├── backend/
│   ├── config.py             # Pydantic Settings & environment configuration
│   ├── main.py               # FastAPI app, lifespan (APScheduler), SSE + REST routers
│   ├── routers/              # auth, campaigns, leads, whatsapp, pipeline, tasks, analytics, settings, notifications, events
│   ├── services/             # discovery, audit, analyzer, scoring, outreach, followup, whatsapp, events, ...
│   ├── tests/                # pytest backend unit & API test suite
│   └── requirements.txt
├── frontend/
│   ├── app/                  # Next.js App Router pages (/today, /inbox, /campaigns, /leads/[id], /pipeline, /tasks, /analytics, /templates, /settings, auth pages)
│   ├── components/           # Shared UI, RealtimeProvider, OutreachQueue, WhatsAppChat, AuditReport, etc.
│   ├── tests/                # Node test runner suite (node --test tests/*.mjs)
│   └── package.json
├── supabase/
│   └── migrations/           # 001_initial_schema.sql, 002_decisions.sql, 003_usability_upgrades.sql
├── tests/
│   └── e2e/                  # Playwright Chromium E2E test suites
└── docs/                     # Architecture, PRD, API reference, security, and QA specs
```

---

## Local Setup

### 1. Database (Supabase)

Run the SQL migrations in order inside your Supabase SQL Editor:
1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
2. [`supabase/migrations/002_decisions.sql`](supabase/migrations/002_decisions.sql)
3. [`supabase/migrations/003_usability_upgrades.sql`](supabase/migrations/003_usability_upgrades.sql)

### 2. Backend Setup (`backend/`)

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and fill in your credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `GEOAPIFY_API_KEY` or `GOOGLE_PLACES_API_KEY`, `AI_API_KEY`, `WAHA_BASE_URL`, `WAHA_API_KEY`, `WEBHOOK_SECRET`).

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux:       source .venv/bin/activate

pip install -r backend/requirements.txt
playwright install chromium
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --workers 1
```

Health check: `GET http://127.0.0.1:8000/health`

### 3. WhatsApp Engine (WAHA via Docker)

```bash
docker run -d --name waha -p 3001:3000 -e WAHA_API_KEY=your_waha_key devlikeapro/waha:latest
```

Once running, open **Settings -> WhatsApp Connection** in the web app to scan the QR code and pair your phone.

### 4. Frontend Setup (`frontend/`)

Copy [`frontend/.env.example`](frontend/.env.example) to `frontend/.env.local` and configure:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_API_URL=http://localhost:8000`

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Open `http://localhost:3000`.

---

## Verification & Testing

- **Backend (`pytest`):**
  ```bash
  python -m pytest backend/tests -q
  ```
- **Frontend Unit Tests, Typecheck, Lint & Production Build:**
  ```bash
  npm --prefix frontend test
  npx --prefix frontend tsc -p frontend/tsconfig.json --noEmit
  npm --prefix frontend run lint
  npm --prefix frontend run build
  ```
- **End-to-End (Playwright Chromium):**
  `tests/e2e/` contains browser verification suites (`npx playwright test`).

---

## Recommended Deployment Topology (Free / Low-Cost)

- **Frontend:** Vercel (`frontend/` root directory, `NEXT_PUBLIC_*` env vars)
- **Backend + Playwright + APScheduler:** Render Web Service (`uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1`)
- **Database & Auth:** Supabase Cloud
- **WAHA (`devlikeapro/waha`):** Persistent Docker host (e.g., AWS EC2 Free Tier instance so paired WhatsApp sessions stay online 24/7 even when your laptop is off)

---

## Documentation Index

Additional engineering notes live under [`docs/`](docs/):
- [`docs/architecture.md`](docs/architecture.md) — System design & data flow
- [`docs/api-reference.md`](docs/api-reference.md) — REST & SSE endpoints
- [`docs/database-schema.md`](docs/database-schema.md) — Schema & RLS model
- [`docs/whatsapp-integration.md`](docs/whatsapp-integration.md) — WAHA multi-session & webhook setup
- [`docs/security.md`](docs/security.md) — Guardrails, opt-out suppression & auth isolation

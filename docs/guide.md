# SignalForge AI — Developer Setup Guide

## Prerequisites

Before starting, ensure you have:

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ (LTS recommended) | Next.js frontend |
| Python | 3.11+ | FastAPI backend |
| pip | Latest | Python package manager |
| Git | Latest | Version control |
| VS Code | Latest | Recommended editor |
| Chrome/Chromium | Latest | Required for Playwright |

---

## 1. Clone the Repository

```bash
git clone <repository-url>
cd signalforge-ai
```

---

## 2. Accounts & API Keys Setup

### 2.1 Supabase (Database + Auth)
1. Go to https://supabase.com and create a free account
2. Create a new project (choose a region close to you)
3. Wait for project to be ready
4. Go to **Settings → API** and copy:
   - `Project URL` → `SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_KEY` (⚠️ keep secret!)
5. Go to **SQL Editor** and run the entire schema from `docs/database-schema.md`
6. Go to **Authentication → Providers** and enable:
   - Email (enabled by default)
   - Google OAuth (optional, requires Google Cloud credentials)

### 2.2 Google Places API
1. Go to https://console.cloud.google.com
2. Create a new project or use existing
3. Enable **Places API (New)** from API Library
4. Go to **Credentials** and create an API key
5. Restrict the API key:
   - Application restriction: IP addresses (your server IPs)
   - API restriction: Places API only
6. Copy the API key → `GOOGLE_PLACES_API_KEY`
7. Set up a billing account (required for Places API)

### 2.3 AI API (choose one)

**Option A: Google Gemini**
1. Go to https://aistudio.google.com/apikey
2. Create an API key
3. Copy → `AI_API_KEY`
4. Set `AI_PROVIDER=gemini`

**Option B: Anthropic Claude**
1. Go to https://console.anthropic.com
2. Create an API key
3. Copy → `AI_API_KEY`
4. Set `AI_PROVIDER=claude`

### 2.4 WhatsApp Business API (choose one)

**Option A: Twilio**
1. Go to https://www.twilio.com and create account
2. Set up a WhatsApp Sender:
   - Go to **Messaging → Try it Out → WhatsApp**
   - Follow the sandbox setup for testing
   - For production: register a WhatsApp Business number
3. Copy from **Account → API Credentials**:
   - Account SID → `WHATSAPP_ACCOUNT_SID`
   - Auth Token → `WHATSAPP_AUTH_TOKEN`
   - WhatsApp number → `WHATSAPP_FROM_NUMBER`
4. Configure webhook URL (after backend is deployed):
   - URL: `https://your-api.com/api/webhooks/whatsapp`

**Option B: Gupshup**
1. Go to https://www.gupshup.io and create account
2. Set up WhatsApp channel
3. Copy API key and number
4. Configure webhook URL

> **Note:** For development, Twilio's WhatsApp Sandbox is free. Production requires a registered WhatsApp Business Account with Meta verification.

---

## 3. Backend Setup (FastAPI)

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Install Playwright browsers
playwright install chromium
```

### Requirements File
```
# backend/requirements.txt
fastapi==0.115.0
uvicorn[standard]==0.30.0
pydantic==2.9.0
pydantic-settings==2.5.0
supabase==2.9.0
httpx==0.27.0
python-multipart==0.0.12
python-jose[cryptography]==3.3.0

# AI
google-generativeai==0.8.0     # For Gemini
anthropic==0.39.0               # For Claude

# WhatsApp
twilio==9.3.0                   # For Twilio

# Website Audit
playwright==1.48.0

# Scheduling
apscheduler==3.10.4

# Utilities
python-dotenv==1.0.1
```

### Create Backend .env File
```bash
# backend/.env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
GOOGLE_PLACES_API_KEY=AIzaSy...
AI_PROVIDER=gemini
AI_API_KEY=AIzaSy...
AI_MODEL=gemini-2.0-flash
WHATSAPP_PROVIDER=twilio
WHATSAPP_ACCOUNT_SID=AC...
WHATSAPP_AUTH_TOKEN=...
WHATSAPP_FROM_NUMBER=+1234567890
WEBHOOK_SECRET=your-webhook-secret
CORS_ORIGINS=http://localhost:3000
```

### Run Backend
```bash
uvicorn main:app --reload --port 8000
```

Backend will be available at: http://localhost:8000
API docs at: http://localhost:8000/docs

---

## 4. Frontend Setup (Next.js)

```bash
cd frontend

# Install dependencies
npm install
```

### Create Frontend .env.local File
```bash
# frontend/.env.local
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Run Frontend
```bash
npm run dev
```

Frontend will be available at: http://localhost:3000

---

## 5. Database Setup

### Run Schema Migration
1. Open Supabase Dashboard
2. Go to **SQL Editor**
3. Copy the entire SQL from `docs/database-schema.md`
4. Run it
5. Verify all tables are created in **Table Editor**

### Verify Tables Created
You should see these tables:
- profiles
- campaigns
- leads
- website_audits
- evidence_items
- ai_analyses
- whatsapp_messages
- tasks
- followup_schedules
- notifications
- api_costs

### Verify RLS Policies
Go to **Authentication → Policies** and verify all RLS policies are active.

---

## 6. Development Workflow

### Daily Development
```bash
# Terminal 1: Backend
cd backend
venv\Scripts\activate    # Windows
uvicorn main:app --reload --port 8000

# Terminal 2: Frontend
cd frontend
npm run dev
```

### Testing
```bash
# Backend tests
cd backend
pytest

# Frontend (if tests exist)
cd frontend
npm test
```

### Adding New shadcn Components
```bash
cd frontend
npx shadcn@latest add <component-name>
```

### Installing New Python Packages
```bash
cd backend
pip install <package-name>
pip freeze > requirements.txt
```

---

## 7. Folder Structure (Complete)

```
signalforge-ai/
├── docs/                           ← Project documentation
│   ├── overview.md
│   ├── prd.md
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-reference.md
│   ├── implementation.md
│   ├── design.md
│   ├── security.md
│   ├── rules.md
│   ├── goal.md
│   ├── guide.md                    ← This file
│   ├── prompts.md
│   ├── whatsapp-integration.md
│   ├── industry-templates.md
│   └── testing.md
│
├── frontend/                        ← Next.js app
│   ├── app/                        ← Pages (App Router)
│   ├── components/                 ← React components
│   ├── lib/                        ← Utilities
│   ├── types/                      ← TypeScript types
│   ├── public/                     ← Static assets
│   ├── .env.local                  ← Frontend env vars
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── next.config.js
│
├── backend/                         ← FastAPI app
│   ├── main.py                     ← App entry point
│   ├── config.py                   ← Settings
│   ├── database.py                 ← Supabase client
│   ├── scheduler.py                ← APScheduler
│   ├── dependencies.py             ← Auth dependencies
│   ├── routers/                    ← API routes
│   ├── services/                   ← Business logic
│   ├── models/                     ← Pydantic models
│   ├── prompts/                    ← AI prompt templates
│   ├── tests/                      ← Test files
│   ├── .env                        ← Backend env vars
│   └── requirements.txt
│
├── supabase/                        ← DB migrations
│   └── migrations/
│       └── 001_initial_schema.sql
│
├── .gitignore
├── README.md
└── SignalForge AI-complete flow-overivew.txt
```

---

## 8. Common Issues & Solutions

### Playwright Not Working
```bash
# Ensure Chromium is installed
playwright install chromium

# If permission issues on Linux/Mac:
sudo playwright install-deps
```

### Supabase Connection Error
- Check `SUPABASE_URL` doesn't have trailing slash
- Verify `SUPABASE_SERVICE_KEY` is the service_role key, not anon key
- Ensure project is active (not paused due to inactivity on free tier)

### Google Places API Error 403
- Billing must be enabled on Google Cloud project
- Places API must be enabled in API Library
- API key must not have IP restrictions blocking your machine

### WhatsApp Sandbox Messages Not Arriving
- Join the Twilio sandbox first (send the join code via WhatsApp)
- Sandbox messages only go to registered numbers
- Production requires approved WhatsApp Business Account

### AI API Rate Limit
- Gemini free tier: 15 requests/minute
- Add delays between batch AI calls
- Use exponential backoff on 429 errors

---

## 9. Useful Commands

```bash
# Check all Python dependencies are installed
pip check

# Format Python code
black .

# Lint Python code
ruff check .

# Generate requirements.txt from current env
pip freeze > requirements.txt

# Check Next.js build
cd frontend && npm run build

# Check TypeScript errors
cd frontend && npx tsc --noEmit
```

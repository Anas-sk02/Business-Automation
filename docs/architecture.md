# SignalForge AI — System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js)                          │
│                        Hosted on Vercel                            │
│                                                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐│
│  │Dashboard │ │Campaigns │ │  Leads   │ │ Pipeline │ │Analytics ││
│  │  Home    │ │  CRUD    │ │  Detail  │ │  Kanban  │ │  Charts  ││
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘│
│       └─────────────┴─────────────┴─────────────┴─────────────┘     │
│                              │ API Calls                            │
│                              │ (REST + Polling)                     │
└──────────────────────────────┼──────────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                      BACKEND (FastAPI)                               │
│                   Hosted on Railway/Render                            │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │                        API Layer (Routers)                      │ │
│  │  auth.py │ campaigns.py │ leads.py │ whatsapp.py │ analytics.py│ │
│  │          │ tasks.py     │ pipeline.py                           │ │
│  └──────────────────────────┬──────────────────────────────────────┘ │
│                              │                                       │
│  ┌───────────────────────────┴──────────────────────────────────────┐│
│  │                     Service Layer                                ││
│  │                                                                  ││
│  │  ┌────────────┐ ┌──────────┐ ┌──────────────┐ ┌──────────────┐ ││
│  │  │ Discovery  │ │  Audit   │ │ AI Analysis  │ │   Scoring    │ ││
│  │  │ Service    │ │ Service  │ │   Service    │ │   Service    │ ││
│  │  │            │ │          │ │              │ │              │ ││
│  │  │ Geoapify / │ │Playwright│ │ Gemini/      │ │ Rule-based   │ ││
│  │  │ Google Pl. │ │Lighthouse│ │ Claude API   │ │ Calculator   │ ││
│  │  └────────────┘ └──────────┘ └──────────────┘ └──────────────┘ ││
│  │                                                                  ││
│  │  ┌────────────┐ ┌──────────┐ ┌──────────────┐ ┌──────────────┐ ││
│  │  │ WhatsApp   │ │ Follow-up│ │ Verification │ │    Reply     │ ││
│  │  │ Service    │ │ Service  │ │   Service    │ │ Classifier   │ ││
│  │  │            │ │          │ │              │ │              │ ││
│  │  │ WAHA /     │ │APSchedule│ │ Evidence     │ │ AI-based     │ ││
│  │  │ Twilio     │ │   r      │ │ Checker      │ │ Categorizer  │ ││
│  │  └────────────┘ └──────────┘ └──────────────┘ └──────────────┘ ││
│  └──────────────────────────────────────────────────────────────────┘│
│                              │                                       │
│  ┌───────────────────────────┴──────────────────────────────────────┐│
│  │                   Background Processing                          ││
│  │                                                                  ││
│  │  FastAPI BackgroundTasks          APScheduler                    ││
│  │  ├── Discovery jobs               ├── Follow-up checker (hourly)││
│  │  ├── Website audit jobs            └── Cleanup tasks (daily)    ││
│  │  ├── AI analysis jobs                                           ││
│  │  └── Batch operations                                           ││
│  └──────────────────────────────────────────────────────────────────┘│
└──────────────────────────────┬───────────────────────────────────────┘
                               │
              ┌────────────────┼────────────────────┐
              ▼                ▼                    ▼
┌──────────────────┐ ┌────────────────┐ ┌───────────────────┐
│   Supabase       │ │  External APIs │ │ WhatsApp Webhooks │
│                  │ │                │ │                   │
│ ┌──────────────┐ │ │ Geoapify/Google│ │ Delivery status   │
│ │ PostgreSQL   │ │ │ Gemini/Claude  │ │ Read receipts     │
│ │ (Database)   │ │ │ WAHA / Twilio  │ │ Incoming replies  │
│ ├──────────────┤ │ │                │ │                   │
│ │ Auth         │ │ └────────────────┘ └───────────────────┘
│ │ (Users/JWT)  │ │
│ ├──────────────┤ │
│ │ Storage      │ │
│ │ (Screenshots)│ │
│ └──────────────┘ │
└──────────────────┘
```

---

## Component Architecture

### Frontend Components

```
app/
├── layout.tsx                    ← Root layout with sidebar + header
├── page.tsx                      ← Dashboard home
├── login/page.tsx                ← Auth: login
├── signup/page.tsx               ← Auth: signup
├── campaigns/
│   ├── page.tsx                  ← Campaign list
│   ├── new/page.tsx              ← Create campaign form
│   └── [id]/
│       ├── page.tsx              ← Campaign detail (lead list)
│       └── analytics/page.tsx    ← Campaign analytics
├── leads/
│   └── [id]/page.tsx             ← Lead detail (full view)
├── pipeline/page.tsx             ← Kanban board
├── tasks/page.tsx                ← Task list
└── analytics/page.tsx            ← Global analytics

components/
├── ui/                           ← shadcn/ui primitives
│   ├── button.tsx
│   ├── card.tsx
│   ├── table.tsx
│   ├── dialog.tsx
│   ├── badge.tsx
│   ├── tabs.tsx
│   ├── select.tsx
│   ├── input.tsx
│   ├── textarea.tsx
│   ├── dropdown-menu.tsx
│   ├── progress.tsx
│   ├── skeleton.tsx
│   ├── toast.tsx
│   └── ... (other shadcn components)
├── layout/
│   ├── Sidebar.tsx               ← Navigation sidebar
│   ├── Header.tsx                ← Top header with user menu
│   └── PageContainer.tsx         ← Page wrapper with padding
├── campaign/
│   ├── CampaignForm.tsx          ← Create/edit campaign form
│   ├── CampaignCard.tsx          ← Campaign summary card
│   ├── CampaignList.tsx          ← List of campaigns
│   ├── IndustrySelector.tsx      ← Industry picker with templates
│   └── DiscoveryProgress.tsx     ← Progress bar during discovery
├── lead/
│   ├── LeadCard.tsx              ← Lead summary card
│   ├── LeadTable.tsx             ← Sortable/filterable lead table
│   ├── LeadHeader.tsx            ← Business name, rating, score
│   ├── ScoreBreakdown.tsx        ← Score components visualization
│   └── ActivityTimeline.tsx      ← Lead activity log
├── audit/
│   ├── AuditReport.tsx           ← Full audit results section
│   ├── LighthouseScores.tsx      ← Performance score badges
│   ├── ScreenshotViewer.tsx      ← Desktop/mobile screenshot tabs
│   ├── FindingsList.tsx          ← List of detected issues
│   └── EvidenceViewer.tsx        ← Evidence detail modal
├── analysis/
│   ├── AIAnalysis.tsx            ← AI report display
│   ├── OpportunityCard.tsx       ← Single opportunity with evidence
│   └── VerificationBadge.tsx     ← Verified/Unverified badge
├── whatsapp/
│   ├── WhatsAppChat.tsx          ← Chat-style conversation view
│   ├── MessageDraftEditor.tsx    ← Edit message before sending
│   ├── MessageBubble.tsx         ← Individual message bubble
│   └── MessageStatusIcon.tsx     ← Sent/delivered/read icons
├── pipeline/
│   ├── PipelineBoard.tsx         ← Kanban board container
│   ├── PipelineColumn.tsx        ← Stage column
│   └── PipelineCard.tsx          ← Draggable lead card
├── tasks/
│   ├── TaskList.tsx              ← Task list with filters
│   └── TaskCard.tsx              ← Individual task card
├── analytics/
│   ├── StatsCards.tsx            ← Overview stat cards
│   ├── FunnelChart.tsx           ← Conversion funnel
│   ├── WhatsAppMetrics.tsx       ← WhatsApp-specific charts
│   └── CostBreakdown.tsx        ← API cost display
└── shared/
    ├── LoadingState.tsx          ← Skeleton loading
    ├── EmptyState.tsx            ← Empty state with illustration
    ├── ErrorState.tsx            ← Error display with retry
    └── NotificationCenter.tsx    ← Bell icon + dropdown
```

### Backend Components

```
backend/
├── main.py                       ← FastAPI app, CORS, lifespan, scheduler
├── config.py                     ← Settings from environment variables
├── database.py                   ← Supabase client initialization
├── scheduler.py                  ← APScheduler configuration
├── dependencies.py               ← Shared dependencies (auth, db)
│
├── routers/                      ← API endpoint handlers
│   ├── auth.py                   ← POST /signup, /login, GET /me
│   ├── campaigns.py              ← CRUD + start-discovery + status
│   ├── leads.py                  ← CRUD + start-audit + analysis
│   ├── whatsapp.py               ← Draft, send, messages, webhook
│   ├── tasks.py                  ← CRUD + upcoming
│   ├── pipeline.py               ← GET pipeline, PUT stage
│   └── analytics.py              ← GET overview, campaign stats
│
├── services/                     ← Business logic
│   ├── discovery.py              ← Google Places API integration
│   ├── audit.py                  ← Playwright + Lighthouse audit
│   ├── ai_analysis.py            ← LLM structured analysis
│   ├── verification.py           ← Claim verification logic
│   ├── scoring.py                ← Lead fit score calculation
│   ├── whatsapp.py               ← WhatsApp API client (send/receive)
│   ├── message_generator.py      ← AI message draft generation
│   ├── reply_classifier.py       ← AI reply classification
│   └── followup.py               ← Follow-up scheduling logic
│
├── models/                       ← Pydantic request/response models
│   ├── campaign.py
│   ├── lead.py
│   ├── audit.py
│   ├── analysis.py
│   ├── message.py
│   ├── task.py
│   └── analytics.py
│
└── prompts/                      ← AI prompt templates
    ├── business_analysis.py      ← Analysis prompts per industry
    ├── reply_classification.py   ← Reply categorization prompt
    ├── message_generation.py     ← WhatsApp message generation prompt
    └── industry_contexts.py      ← Industry-specific context data
```

---

## Data Flow Diagrams

### Flow 1: Campaign Discovery

```
User clicks "Start Discovery"
         │
         ▼
┌─────────────────┐
│  POST /api/     │
│  campaigns/{id}/│
│  start-discovery│
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────┐
│  Validate       │────▶│  Update campaign │
│  campaign exists│     │  status =        │
│  + belongs to   │     │  "discovering"   │
│  user           │     └────────┬─────────┘
└─────────────────┘              │
                                 ▼
                    ┌────────────────────────┐
                    │  Start BackgroundTask  │
                    │  (non-blocking)        │
                    └────────────┬───────────┘
                                 │
                    ┌────────────▼───────────┐
                    │  Generate Search       │
                    │  Queries (AI or rules) │
                    │                        │
                    │  "coaching Nagpur"      │
                    │  "tuition Nagpur"       │
                    │  "classes Nagpur"       │
                    │  "IIT coaching Nagpur"  │
                    └────────────┬───────────┘
                                 │
                    ┌────────────▼───────────┐
                    │  For each query:       │
                    │  ┌──────────────────┐  │
                    │  │ Google Places    │  │
                    │  │ Text Search API  │  │
                    │  └────────┬─────────┘  │
                    │           │             │
                    │  ┌────────▼─────────┐  │
                    │  │ Parse results    │  │
                    │  │ Extract fields   │  │
                    │  └────────┬─────────┘  │
                    │           │             │
                    │  ┌────────▼─────────┐  │
                    │  │ Deduplicate      │  │
                    │  │ (place_id,phone) │  │
                    │  └────────┬─────────┘  │
                    │           │             │
                    │  ┌────────▼─────────┐  │
                    │  │ Save to DB       │  │
                    │  │ (immediate)      │  │
                    │  └─────────────────┘  │
                    └────────────┬───────────┘
                                 │
                    ┌────────────▼───────────┐
                    │  Update campaign:      │
                    │  status = "discovery_  │
                    │  complete"             │
                    │  total_found = 42      │
                    └────────────────────────┘

Meanwhile, frontend polls:
GET /api/campaigns/{id}/status
→ Returns: { status, leads_found, total_expected, progress_pct }
```

### Flow 2: Website Audit

```
User clicks "Start Audit" (single lead or batch)
         │
         ▼
┌─────────────────┐
│  POST /api/     │
│  leads/{id}/    │
│  start-audit    │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────────┐
│              BackgroundTask                  │
│                                              │
│  ┌────────────────────────────────────────┐  │
│  │ 1. DNS Resolution Check               │  │
│  │    → Does domain resolve?              │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 2. Playwright: Load Page               │  │
│  │    → Navigate to URL                   │  │
│  │    → Wait for load (max 30s)           │  │
│  │    → Check HTTP status                 │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 3. Desktop Screenshot (1920x1080)      │  │
│  │    → Capture viewport                  │  │
│  │    → Upload to Supabase Storage        │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 4. Mobile Test (375x812)               │  │
│  │    → Set viewport                      │  │
│  │    → Check horizontal overflow         │  │
│  │    → Capture mobile screenshot         │  │
│  │    → Upload to Supabase Storage        │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 5. Content Extraction                  │  │
│  │    → Find phone numbers (regex)        │  │
│  │    → Find email addresses (regex)      │  │
│  │    → Find <form> elements              │  │
│  │    → Find social media links           │  │
│  │    → Find WhatsApp links               │  │
│  │    → Extract <title>, <meta>, <h1>     │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 6. Link Check                          │  │
│  │    → Find all internal <a> links       │  │
│  │    → HEAD request each link            │  │
│  │    → Record broken links (404, 500)    │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 7. Industry-Specific Checks            │  │
│  │    → Based on campaign.industry        │  │
│  │    → Check for industry-relevant pages │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 8. Lighthouse Audit                    │  │
│  │    → Run via CLI or npm package        │  │
│  │    → Collect Performance score         │  │
│  │    → Collect SEO score                 │  │
│  │    → Collect Accessibility score       │  │
│  │    → Collect Best Practices score      │  │
│  └──────────────┬─────────────────────────┘  │
│                 │                             │
│  ┌──────────────▼─────────────────────────┐  │
│  │ 9. Save Results                        │  │
│  │    → website_audits table              │  │
│  │    → evidence_items table (per finding)│  │
│  │    → Update lead.pipeline_stage        │  │
│  └──────────────────────────────────────────  │
└──────────────────────────────────────────────┘
```

### Flow 3: AI Analysis + Scoring

```
Triggered after audit completes
         │
         ▼
┌─────────────────────────────────────────────┐
│  1. Collect all data for the lead           │
│     ├── Lead info (name, category, rating)  │
│     ├── Audit results (all findings)        │
│     ├── Screenshots (URLs)                  │
│     ├── Lighthouse scores                   │
│     └── Industry context template           │
└────────────────┬────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────┐
│  2. Build structured prompt                 │
│     ├── Business data section               │
│     ├── Audit results section               │
│     ├── Industry context section            │
│     ├── Service offering section            │
│     └── Output format specification (JSON)  │
└────────────────┬────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────┐
│  3. Send to AI API (Gemini/Claude)          │
│     → Request structured JSON response      │
│     → Parse response                        │
└────────────────┬────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────┐
│  4. Verify claims                           │
│     For each opportunity in AI response:    │
│     ├── Find matching evidence in DB        │
│     ├── If evidence exists → "verified"     │
│     ├── If contradicted → "contradicted"    │
│     ├── If no evidence → "unverified"       │
│     └── Remove contradicted claims          │
└────────────────┬────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────┐
│  5. Calculate lead fit score                │
│     ├── Industry match     → +20           │
│     ├── Location match     → +15           │
│     ├── Website issues     → +25           │
│     ├── Evidence quality   → +15           │
│     ├── Contact available  → +10           │
│     ├── Phone available    → +10           │
│     └── Rating >= 3.5      → +5            │
│                             ────            │
│                         Total: 0-100        │
└────────────────┬────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────┐
│  6. Save to database                        │
│     ├── ai_analyses table                   │
│     ├── Update lead.fit_score               │
│     └── Update lead.pipeline_stage          │
│         → "qualified" if score >= threshold │
└─────────────────────────────────────────────┘
```

### Flow 4: WhatsApp Outreach + Reply

```
┌─────────────────────────────────────────────────────────────┐
│                    OUTBOUND FLOW                             │
│                                                              │
│  User approves message draft                                 │
│         │                                                    │
│         ▼                                                    │
│  ┌────────────────────┐                                      │
│  │ POST /api/leads/   │                                      │
│  │ {id}/whatsapp/send │                                      │
│  └─────────┬──────────┘                                      │
│            │                                                  │
│            ▼                                                  │
│  ┌────────────────────┐    ┌─────────────────────┐           │
│  │ WhatsApp Service   │───▶│ Twilio/Gupshup API  │           │
│  │ sends template msg │    │ POST /messages      │           │
│  └────────────────────┘    └──────────┬──────────┘           │
│                                       │                      │
│            ┌──────────────────────────┘                      │
│            ▼                                                  │
│  ┌────────────────────┐                                      │
│  │ Save to DB:        │                                      │
│  │ status = "sent"    │                                      │
│  │ wa_message_id =    │                                      │
│  │ "wamid_xxx"        │                                      │
│  └────────────────────┘                                      │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                  WEBHOOK FLOW (DELIVERY)                      │
│                                                               │
│  Twilio/Gupshup sends webhook                                │
│         │                                                     │
│         ▼                                                     │
│  ┌──────────────────────┐                                     │
│  │ POST /api/webhooks/  │                                     │
│  │ whatsapp             │                                     │
│  └──────────┬───────────┘                                     │
│             │                                                 │
│             ▼                                                 │
│  ┌──────────────────────┐                                     │
│  │ Validate webhook     │                                     │
│  │ signature            │                                     │
│  └──────────┬───────────┘                                     │
│             │                                                 │
│             ▼                                                 │
│  ┌──────────────────────┐                                     │
│  │ Parse event type:    │                                     │
│  │ • sent               │                                     │
│  │ • delivered          │                                     │
│  │ • read               │                                     │
│  │ • failed             │                                     │
│  └──────────┬───────────┘                                     │
│             │                                                 │
│             ▼                                                 │
│  ┌──────────────────────┐                                     │
│  │ Update message       │                                     │
│  │ status in DB         │                                     │
│  └──────────────────────┘                                     │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│                  WEBHOOK FLOW (REPLY)                          │
│                                                                │
│  Lead replies on WhatsApp                                      │
│         │                                                      │
│         ▼                                                      │
│  ┌──────────────────────┐                                      │
│  │ POST /api/webhooks/  │                                      │
│  │ whatsapp             │                                      │
│  └──────────┬───────────┘                                      │
│             │                                                  │
│             ▼                                                  │
│  ┌──────────────────────┐                                      │
│  │ Detect: incoming msg │                                      │
│  │ Match to lead by     │                                      │
│  │ phone number         │                                      │
│  └──────────┬───────────┘                                      │
│             │                                                  │
│             ▼                                                  │
│  ┌──────────────────────┐                                      │
│  │ Save inbound message │                                      │
│  │ to whatsapp_messages │                                      │
│  │ direction = "inbound"│                                      │
│  └──────────┬───────────┘                                      │
│             │                                                  │
│             ▼                                                  │
│  ┌──────────────────────┐    ┌────────────────────────┐        │
│  │ AI Reply Classifier  │───▶│ Classify reply:        │        │
│  │ (Gemini/Claude)      │    │ interested / not_int / │        │
│  │                      │    │ wants_info / pricing / │        │
│  │                      │    │ meeting / stop / unclear│       │
│  └──────────────────────┘    └──────────┬─────────────┘        │
│                                         │                      │
│             ┌───────────────────────────┘                      │
│             │                                                  │
│             ▼                                                  │
│  ┌──────────────────────┐                                      │
│  │ Update lead:         │                                      │
│  │ • pipeline_stage     │                                      │
│  │ • Cancel follow-ups  │                                      │
│  │ • Create task        │                                      │
│  │ • Send notification  │                                      │
│  └──────────────────────┘                                      │
└────────────────────────────────────────────────────────────────┘
```

### Flow 5: Follow-up Engine

```
┌──────────────────────────────────────────────────────────┐
│              APScheduler (runs every hour)                │
│                                                           │
│  ┌──────────────────────────────────────────────────┐    │
│  │ 1. Query: followup_schedules                     │    │
│  │    WHERE status = 'pending'                      │    │
│  │    AND scheduled_for <= NOW()                    │    │
│  └──────────────┬───────────────────────────────────┘    │
│                 │                                        │
│                 ▼                                        │
│  ┌──────────────────────────────────────────────────┐    │
│  │ 2. For each pending follow-up:                   │    │
│  │                                                   │    │
│  │    ┌────────────────────────────┐                 │    │
│  │    │ Check: has lead replied?   │                 │    │
│  │    │ → YES: cancel follow-up   │                 │    │
│  │    │ → NO: continue            │                 │    │
│  │    └────────────┬───────────────┘                 │    │
│  │                 │                                 │    │
│  │    ┌────────────▼───────────────┐                 │    │
│  │    │ Check: is quiet hours?     │                 │    │
│  │    │ → YES: skip, try next hour │                 │    │
│  │    │ → NO: continue             │                 │    │
│  │    └────────────┬───────────────┘                 │    │
│  │                 │                                 │    │
│  │    ┌────────────▼───────────────┐                 │    │
│  │    │ Check: max attempts?       │                 │    │
│  │    │ → YES: mark no_response    │                 │    │
│  │    │ → NO: continue             │                 │    │
│  │    └────────────┬───────────────┘                 │    │
│  │                 │                                 │    │
│  │    ┌────────────▼───────────────┐                 │    │
│  │    │ Check: lead opted out?     │                 │    │
│  │    │ → YES: cancel, suppress    │                 │    │
│  │    │ → NO: continue             │                 │    │
│  │    └────────────┬───────────────┘                 │    │
│  │                 │                                 │    │
│  │    ┌────────────▼───────────────┐                 │    │
│  │    │ Generate follow-up draft   │                 │    │
│  │    │ (AI message generation)    │                 │    │
│  │    └────────────┬───────────────┘                 │    │
│  │                 │                                 │    │
│  │    ┌────────────▼───────────────┐                 │    │
│  │    │ If auto_send enabled:      │                 │    │
│  │    │ → Send via WhatsApp API    │                 │    │
│  │    │ If manual approval:        │                 │    │
│  │    │ → Create draft + notify    │                 │    │
│  │    └────────────────────────────┘                 │    │
│  └──────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────┘
```

---

## Communication Between Components

### Frontend → Backend

```
Method: REST API calls via fetch()
Auth: Bearer token (Supabase JWT) in Authorization header
Format: JSON request/response bodies
Base URL: NEXT_PUBLIC_API_URL environment variable

Polling: For long-running tasks (discovery, audit):
  - Frontend polls GET /status endpoint every 3 seconds
  - Stops polling when status = "complete" or "failed"
  - Shows progress bar based on response data
```

### Backend → Database

```
Method: Supabase Python client (supabase-py)
Connection: SUPABASE_URL + SUPABASE_SERVICE_KEY
Pattern: Direct table operations (insert, select, update, delete)
Auth: Service key for backend operations (bypasses RLS)
RLS: Row Level Security policies enforce user-level data isolation
```

### Backend → External APIs

```
Discovery (Geoapify): httpx async HTTP client (Default, 100% Free)
Discovery (Google Places): httpx async HTTP client (Alternative)
AI (Gemini): google-genai Python SDK (gemini-2.5-flash)
AI (Claude): anthropic Python SDK
WhatsApp (WAHA): httpx async HTTP client (Default, port 3001, 100% Free)
WhatsApp (Twilio): twilio Python SDK (Alternative)

All external calls wrapped in try/except with:
  - Timeout handling (30s default)
  - Retry logic (3 attempts with exponential backoff)
  - Error logging
  - Cost tracking
```

### External → Backend (Webhooks)

```
WhatsApp webhooks: POST /api/webhooks/whatsapp
  - WAHA: receives message and message.ack events from local container
  - Twilio: validates X-Twilio-Signature header
  - Processes: delivery status, read receipts, incoming messages
  - Idempotent: checks message_id to prevent duplicate processing
```

---

## Deployment Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│                  │     │                   │     │                  │
│     Vercel       │     │ Railway / Render  │     │    Supabase      │
│                  │     │                   │     │                  │
│  Next.js App     │────▶│  FastAPI App      │────▶│  PostgreSQL      │
│  (Frontend)      │     │  (Backend)        │     │  Auth            │
│                  │     │                   │     │  Storage         │
│  Static + SSR    │     │  Python 3.11+     │     │                  │
│  Edge Network    │     │  Auto-scaling     │     │  Managed         │
│                  │     │  Dockerfile       │     │  Backups         │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                              │
                              │ Outbound API calls
                              ▼
                    ┌──────────────────┐
                    │  External APIs   │
                    │                  │
                    │  Geoapify/Google │
                    │  Gemini/Claude   │
                    │  WAHA / Twilio   │
                    └──────────────────┘
```

### Environment Variables

```bash
# Backend (.env)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...
DISCOVERY_PROVIDER=geoapify  # or "google_places"
GEOAPIFY_API_KEY=d680...
GOOGLE_PLACES_API_KEY=AIza... # optional fallback
AI_PROVIDER=gemini          # or "claude"
AI_API_KEY=...
AI_MODEL=gemini-2.5-flash   # or "claude-sonnet-4-20250514"
WHATSAPP_PROVIDER=waha      # or "twilio"
WAHA_BASE_URL=http://127.0.0.1:3001
WHATSAPP_ACCOUNT_SID=AC...  # if using twilio
WHATSAPP_AUTH_TOKEN=...     # if using twilio
WHATSAPP_FROM_NUMBER=+1...  # if using twilio
WEBHOOK_SECRET=...
CORS_ORIGINS=http://localhost:3000

# Frontend (.env.local)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_API_URL=http://localhost:8000
```

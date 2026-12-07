# SignalForge AI — Implementation Guide

## Overview

This is the stage-by-stage implementation guide. Each stage has specific files to create, the order in which to build them, and what to test before moving to the next stage.

**Rule: Complete each stage fully and test it before starting the next.**

---

## Stage 1: Foundation (Week 1)

### 1.1 Supabase Setup
```
Action: Create Supabase project
Action: Run full SQL schema from docs/database-schema.md
Action: Enable Google OAuth in Authentication → Providers
Action: Create a Storage bucket named "screenshots" (public: false)
Action: Note down SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY
```

### 1.2 Backend Foundation
Create files in this order:

**File 1: `backend/.env`**
- All environment variables (see guide.md)

**File 2: `backend/requirements.txt`**
- All Python dependencies (see guide.md)

**File 3: `backend/config.py`**
```python
# Load all settings from .env using pydantic-settings
# Define Settings class with all environment variables
# Export singleton: settings = Settings()
```

**File 4: `backend/database.py`**
```python
# Initialize Supabase client using settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY
# Export: supabase client instance
```

**File 5: `backend/dependencies.py`**
```python
# Define get_current_user() dependency
# Extracts JWT from Authorization header
# Validates with Supabase auth
# Returns user object with id, email
# Raises 401 if invalid
```

**File 6: `backend/main.py`**
```python
# Create FastAPI app
# Add CORS middleware (allow settings.CORS_ORIGINS)
# Include all routers with prefixes
# Add health check endpoint: GET /health
# Add lifespan handler for scheduler startup/shutdown
```

**File 7: `backend/routers/auth.py`**
```python
# POST /api/auth/signup — create user via Supabase Auth
# POST /api/auth/login — login and return JWT
# GET /api/auth/me — return current user profile
# PUT /api/auth/profile — update user profile (name, company, whatsapp number)
```

**File 8: `backend/routers/campaigns.py`**
```python
# POST /api/campaigns — create campaign (validate with Pydantic model)
# GET /api/campaigns — list user's campaigns with lead counts
# GET /api/campaigns/{id} — get single campaign with stats
# PUT /api/campaigns/{id} — update campaign settings
# DELETE /api/campaigns/{id} — delete campaign and all related data
```

**File 9: `backend/models/campaign.py`**
```python
# CreateCampaignRequest — all campaign form fields
# CampaignResponse — campaign data for API responses
# CampaignListResponse — list with pagination
# CampaignStatus enum
```

### 1.3 Frontend Foundation
Create Next.js app and configure.

**Step 1: Initialize Next.js**
```bash
npx -y create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --use-npm
```

**Step 2: Install shadcn/ui**
```bash
cd frontend
npx shadcn@latest init
# Choose: New York style, Zinc base color, CSS variables: yes
```

**Step 3: Install core shadcn components**
```bash
npx shadcn@latest add button card input label table tabs badge select textarea dialog dropdown-menu progress skeleton toast form checkbox switch separator avatar tooltip sheet
```

**Step 4: Install additional packages**
```bash
npm install @supabase/supabase-js @supabase/ssr lucide-react date-fns next-themes
```

**Step 5: Create core files**

**File: `frontend/lib/supabase.ts`**
- Supabase browser client using NEXT_PUBLIC env vars
- createBrowserClient() function

**File: `frontend/lib/api.ts`**
- apiClient() function for all backend API calls
- Includes auth token from Supabase session
- Error handling wrapper

**File: `frontend/types/index.ts`**
- All TypeScript interfaces matching backend Pydantic models
- Campaign, Lead, Audit, Analysis, Message, Task types
- PipelineStage union type

**File: `frontend/app/layout.tsx`**
- Root layout with Inter font
- Theme provider (dark mode default)
- Supabase auth provider
- Sidebar + Header layout for authenticated pages

**File: `frontend/components/layout/Sidebar.tsx`**
- Navigation: Home, Campaigns, Pipeline, Tasks, Analytics
- Logo at top
- User info at bottom
- Collapsible on tablet

**File: `frontend/components/layout/Header.tsx`**
- Page title (dynamic)
- Notification bell (placeholder)
- User dropdown menu (profile, settings, logout)

**File: `frontend/app/login/page.tsx`**
- Login form (email + password)
- Google OAuth button
- Link to signup

**File: `frontend/app/signup/page.tsx`**
- Signup form (name, email, password)
- Google OAuth button
- Link to login

**File: `frontend/app/page.tsx` (Dashboard)**
- Stat cards (Total Leads, Contacted, Replied, Won) — placeholder data initially
- Recent campaigns list
- Upcoming tasks section

**File: `frontend/app/campaigns/page.tsx`**
- Campaign list with status, lead count
- "New Campaign" button

**File: `frontend/app/campaigns/new/page.tsx`**
- Complete campaign creation form
- Industry selector with pre-loaded templates
- Location input
- Service selection
- Opportunity signal checkboxes
- WhatsApp settings
- Save Draft / Start Discovery buttons

### 1.4 Stage 1 Testing
```
✅ User can sign up with email
✅ User can log in
✅ Dashboard shows (with placeholder data)
✅ Sidebar navigation works
✅ User can create a campaign (saves to Supabase)
✅ Campaign list shows created campaigns
✅ Campaign detail page shows campaign info
✅ Backend /health endpoint responds
✅ Backend /docs shows Swagger UI
```

---

## Stage 2: Discovery Engine (Week 2)

### 2.1 Backend

**File: `backend/services/discovery.py`**
```python
class DiscoveryService:
    async def discover_businesses(campaign_id, industry, location, target_count):
        # 1. Generate search queries (4-8 variations)
        # 2. For each query: call Geoapify Places (Default, 100% Free) or Google Places
        # 3. Parse results into lead records
        # 4. Deduplicate by place_id, phone, website
        # 5. Save to leads table (batch insert)
        # 6. Update campaign progress (queries completed, leads found)
        # 7. Return summary
    
    async def _generate_queries(industry, location, keywords):
        # Return list of search query strings
        # Can use AI to generate smart variations
        # Or use rule-based: "{industry} in {location}", "{keywords} {location}", etc.
    
    async def _search_places(query):
        # Call Geoapify Places (Default) or Google Places Text Search via httpx
        # Handle pagination (nextPageToken / offset)
        # Return list of place results
    
    async def _parse_place_result(place):
        # Extract: name, address, phone, website, rating, etc.
        # Return structured dict
    
    async def _deduplicate(leads, campaign_id):
        # Check existing leads in campaign by place_id, phone, website
        # Return only new unique leads
```

**File: `backend/routers/campaigns.py` — add endpoints**
```python
# POST /api/campaigns/{id}/start-discovery
#   → Validate campaign, start BackgroundTask with discovery_service
#   → Return 202 Accepted with job status

# GET /api/campaigns/{id}/status
#   → Return discovery progress (status, leads_found, queries_completed)
```

**File: `backend/routers/leads.py`**
```python
# GET /api/campaigns/{id}/leads
#   → List leads with pagination, sorting, filtering
#   → Filters: score range, stage, has_website, has_phone
#   → Sort: score desc, name asc, created_at desc

# GET /api/leads/{id}
#   → Full lead detail with audit and analysis data
```

**File: `backend/models/lead.py`**
```python
# LeadResponse — all lead fields
# LeadListResponse — paginated list
# LeadFilters — query params for filtering
```

### 2.2 Frontend

**File: `frontend/app/campaigns/[id]/page.tsx`**
- Campaign header with name, status, stats
- Discovery progress bar (if status = "discovering")
- Lead table with all columns
- "Start Discovery" button
- Filters above table

**File: `frontend/components/campaign/DiscoveryProgress.tsx`**
- Animated progress bar
- "Discovering... 35/50 leads found"
- Polls GET /status every 3 seconds
- Auto-stops when complete

**File: `frontend/components/lead/LeadTable.tsx`**
- Sortable, filterable table using shadcn Table
- Columns: Name, Location, Rating, Phone, Website, Score, Stage
- Click row → navigate to lead detail
- Pagination

### 2.3 Stage 2 Testing
```
✅ Start discovery for campaign "coaching institutes Nagpur"
✅ Progress bar shows real-time updates
✅ 40+ businesses appear in lead list after discovery
✅ Each lead has: name, address, phone (some), website (some), rating
✅ No duplicate businesses in the list
✅ Lead table is sortable and filterable
✅ Discovery handles API errors gracefully
✅ API cost is tracked in api_costs table
```

---

## Stage 3: Website Audit (Week 3)

### 3.1 Backend

**File: `backend/services/audit.py`**
```python
class AuditService:
    async def audit_website(lead_id):
        # 1. Get lead's website URL
        # 2. DNS resolution check
        # 3. Playwright: load page
        # 4. Desktop screenshot → upload to Supabase Storage
        # 5. Mobile viewport test → screenshot → upload
        # 6. Mobile overflow check
        # 7. Contact info detection (phone, email, forms)
        # 8. Social media link detection
        # 9. Page metadata extraction
        # 10. Broken link check
        # 11. Industry-specific checks
        # 12. Lighthouse audit
        # 13. Save audit results to website_audits
        # 14. Create evidence_items for each finding
        # 15. Update lead pipeline_stage to "researched"
    
    async def _capture_screenshot(page, viewport, lead_id, type):
        # Set viewport size
        # Take screenshot
        # Upload to Supabase Storage
        # Return public URL
    
    async def _check_mobile_overflow(page):
        # Set mobile viewport
        # JS: document.documentElement.scrollWidth > viewport width
        # Return bool + overflow pixels
    
    async def _detect_contact_info(page):
        # Regex for phone numbers
        # Regex for email addresses
        # Query for <form> elements
        # Query for wa.me links
        # Query for social media links
        # Return structured results
    
    async def _check_broken_links(page, base_url):
        # Get all <a> links
        # Filter internal links
        # HEAD request each (timeout 5s)
        # Return broken links list
    
    async def _run_lighthouse(url):
        # Run lighthouse CLI or use Node integration
        # Extract scores: performance, seo, accessibility, best-practices
        # Return scores dict
    
    async def _get_industry_checks(page, industry):
        # Based on industry, check for specific elements
        # Return dict of checks and results
```

**File: `backend/routers/leads.py` — add endpoints**
```python
# POST /api/leads/{id}/start-audit
#   → Start BackgroundTask with audit_service
#   → Return 202

# GET /api/leads/{id}/audit
#   → Return audit results with evidence items
```

### 3.2 Frontend

**File: `frontend/app/leads/[id]/page.tsx`**
- Full lead detail page with tabs
- Business header section
- Tab: Analysis (will be populated in Stage 4)
- Tab: Audit (this stage)
- Tab: WhatsApp (Stage 5)
- Tab: Tasks (Stage 6)

**File: `frontend/components/audit/AuditReport.tsx`**
- Screenshot viewer (desktop/mobile tabs)
- Lighthouse score circles
- Findings list with severity badges
- "Start Audit" button if not yet audited
- Loading state while audit runs

**File: `frontend/components/audit/LighthouseScores.tsx`**
- Circular progress indicators for each score
- Color-coded (red/orange/green)

**File: `frontend/components/audit/ScreenshotViewer.tsx`**
- Tab for Desktop, tab for Mobile
- Image display with zoom capability

### 3.3 Stage 3 Testing
```
✅ Audit runs on a real website (try a local business site)
✅ Desktop and mobile screenshots captured and visible
✅ Lighthouse scores displayed correctly
✅ Mobile overflow detected when present
✅ Contact info found when present on page
✅ Broken links detected
✅ Evidence items created for each finding
✅ Audit handles timeout (>60s) gracefully
✅ Audit handles DNS failure gracefully
✅ Audit handles blocked sites gracefully
✅ Screenshots stored in Supabase Storage
✅ Batch audit works for multiple leads
```

---

## Stage 4: AI Analysis & Scoring (Week 4)

### 4.1 Backend

**File: `backend/prompts/industry_contexts.py`**
- Dictionary of industry-specific contexts
- Each industry has: description, relevant checks, common opportunities, pitch angles

**File: `backend/prompts/business_analysis.py`**
- Build the full analysis prompt with:
  - Business data, audit results, evidence
  - Industry context
  - Output format specification (JSON)
  - Anti-hallucination instructions

**File: `backend/services/ai_analysis.py`**
```python
class AIAnalysisService:
    async def analyze_lead(lead_id):
        # 1. Fetch lead + audit + evidence data
        # 2. Get industry context
        # 3. Build structured prompt
        # 4. Call AI API (Gemini or Claude)
        # 5. Parse structured JSON response
        # 6. Run claim verification
        # 7. Calculate lead fit score
        # 8. Save ai_analyses record
        # 9. Update lead.fit_score and score_breakdown
        # 10. Update lead.pipeline_stage to "qualified" if score >= threshold
```

**File: `backend/services/verification.py`**
```python
class VerificationService:
    async def verify_claims(analysis_result, evidence_items):
        # For each opportunity in analysis:
        #   Find matching evidence in evidence_items
        #   If found and matches → "verified"
        #   If found but contradicts → "contradicted"
        #   If not found → "unverified"
        # Return verification results
```

**File: `backend/services/scoring.py`**
```python
class ScoringService:
    def calculate_score(lead, campaign, audit, analysis):
        # Industry match: +20
        # Location match: +15
        # Website issues: +25 (based on evidence count and severity)
        # Evidence quality: +15 (based on verification rate)
        # Contact available: +10
        # Phone available: +10
        # Rating >= 3.5: +5
        # Return score, breakdown, reasons
```

### 4.2 Frontend

**File: `frontend/components/analysis/AIAnalysis.tsx`**
- Business summary display
- Strengths list
- Opportunities with verification badges
- Recommended service and pitch angle
- Confidence level badge

**File: `frontend/components/lead/ScoreBreakdown.tsx`**
- Visual score breakdown
- Each component with contribution
- Reasons list

### 4.3 Stage 4 Testing
```
✅ AI analysis generates accurate summary for a real business
✅ Opportunities reference actual audit findings
✅ Verification correctly marks verified/unverified claims
✅ Score calculates correctly based on rules
✅ Score breakdown shows on lead detail page
✅ AI does NOT invent data (test with business that has minimal info)
✅ Batch analysis works for multiple leads
✅ API cost tracked
```

---

## Stage 5: WhatsApp Integration (Week 5)

### 5.1 Backend

**File: `backend/prompts/message_generation.py`**
- Prompt for generating personalized WhatsApp messages
- Uses business data, analysis, evidence, pitch angle
- Industry-appropriate tone

**File: `backend/services/message_generator.py`**
```python
class MessageGeneratorService:
    async def generate_draft(lead_id):
        # 1. Fetch lead, analysis, evidence
        # 2. Build message generation prompt
        # 3. Call AI API
        # 4. Parse message text
        # 5. Map to template variables
        # 6. Save as whatsapp_messages record (status="draft")
        # 7. Return draft
```

**File: `backend/services/whatsapp.py`**
```python
class WhatsAppService:
    async def send_message(message_id):
        # 1. Fetch message record
        # 2. Send via WAHA (WhatsApp HTTP API, Default) or Twilio API
        # 3. Update message status to "sent"
        # 4. Store wa_message_id
        # 5. Track API cost (0.00 for WAHA)
    
    async def process_webhook(payload):
        # 1. Validate signature / event structure
        # 2. Parse event type (message or message.ack)
        # 3. If status update → update message status (delivered, read)
        # 4. If incoming message → save, classify, create task
```

**File: `backend/routers/whatsapp.py`**
```python
# POST /api/leads/{id}/whatsapp/draft — generate draft
# PUT /api/leads/{id}/whatsapp/draft — edit draft
# POST /api/leads/{id}/whatsapp/send — send approved message
# GET /api/leads/{id}/whatsapp/messages — conversation history
# POST /api/webhooks/whatsapp — webhook endpoint
```

### 5.2 Frontend

**File: `frontend/components/whatsapp/WhatsAppChat.tsx`**
- Chat-style conversation timeline
- Outbound messages right-aligned (with status icons)
- Inbound messages left-aligned (with classification badge)
- Draft editor at bottom

**File: `frontend/components/whatsapp/MessageDraftEditor.tsx`**
- Editable textarea with AI-generated message
- Regenerate button
- Approve & Send button
- Character count

### 5.3 Stage 5 Testing
```
✅ Draft generates personalized message for a lead
✅ Draft can be edited before sending
✅ Message sends via WhatsApp API (test with sandbox)
✅ Delivery status updates appear (sent, delivered, read)
✅ Incoming reply appears in conversation
✅ Webhook processes events correctly
✅ Duplicate webhook events handled idempotently
✅ Failed message shows error state
```

---

## Stage 6: Follow-ups & Pipeline (Week 6)

### 6.1 Backend

**File: `backend/scheduler.py`**
```python
# Configure APScheduler
# Add job: check_followups — runs every hour
# Add job: cleanup_old_tasks — runs daily
```

**File: `backend/services/followup.py`**
```python
class FollowupService:
    async def schedule_followups(lead_id, campaign_id):
        # Create followup_schedules records
        # Based on campaign.whatsapp_settings (gap days, max attempts)
    
    async def check_pending_followups():
        # Called by scheduler every hour
        # Query pending followups where scheduled_for <= now
        # For each: check if replied, quiet hours, max attempts
        # Generate draft or auto-send based on settings
    
    async def cancel_followups(lead_id, reason):
        # Cancel all pending followups for a lead
        # Called when lead replies or opts out
```

**File: `backend/services/reply_classifier.py`**
```python
class ReplyClassifierService:
    async def classify_reply(message_text, lead_context):
        # Use AI to classify reply
        # Return: classification, confidence
        # Update lead pipeline_stage
        # Create appropriate task
        # Cancel follow-ups if needed
```

**File: `backend/routers/pipeline.py`**
```python
# GET /api/pipeline — kanban board data
# PUT /api/leads/{id}/stage — move lead stage
```

**File: `backend/routers/tasks.py`**
```python
# GET /api/tasks — all pending tasks
# PUT /api/tasks/{id} — update task status
# GET /api/tasks/upcoming — upcoming tasks
```

### 6.2 Frontend

**File: `frontend/app/pipeline/page.tsx`**
- Kanban board with drag-and-drop

**File: `frontend/components/pipeline/PipelineBoard.tsx`**
- Columns for each stage
- Draggable lead cards
- Uses @dnd-kit

**File: `frontend/app/tasks/page.tsx`**
- Task list with filters
- Quick complete and snooze actions

### 6.3 Stage 6 Testing
```
✅ Follow-up scheduled after initial message sent
✅ Follow-up draft created after gap period
✅ Follow-up cancelled when lead replies
✅ Reply classified correctly (test with different reply types)
✅ Pipeline stage updates on reply
✅ Kanban board shows leads in correct stages
✅ Drag-and-drop works between stages
✅ Task created on "interested" reply
✅ Opt-out stops all messaging
✅ Quiet hours respected
```

---

## Stage 7: Analytics & Polish (Week 7)

### 7.1 Backend

**File: `backend/routers/analytics.py`**
```python
# GET /api/analytics/overview — dashboard stats
# GET /api/analytics/campaign/{id} — campaign metrics
```

### 7.2 Frontend

**File: `frontend/app/analytics/page.tsx`**
- Discovery metrics, Outreach metrics, Pipeline metrics, Cost metrics
- Conversion funnel chart
- WhatsApp delivery/reply charts

**File: `frontend/components/analytics/FunnelChart.tsx`**
**File: `frontend/components/analytics/StatsCards.tsx`**
**File: `frontend/components/analytics/CostBreakdown.tsx`**

### 7.3 Polish
- Error states on all pages
- Empty states on all pages
- Loading skeletons on all pages
- Toast notifications for all actions
- Responsive design testing
- Dark/light mode verification

### 7.4 Final Testing
```
✅ Complete flow: Create campaign → Discover → Audit → Analyze → Send WhatsApp → Reply → Win
✅ Analytics show correct numbers
✅ Cost tracking accurate
✅ No crashes on edge cases (empty data, API errors)
✅ All pages responsive
✅ Dark mode looks correct
```

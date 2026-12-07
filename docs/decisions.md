# SignalForge AI: Final Decisions

**This file overrides every other document in `docs/` when they conflict.**
If something is unclear or missing, stop and ask the owner. Do not guess.

Other docs stay useful for detail (field shapes, prompts, design, industry
templates). Paths, names, rules and numbers come from here.

---

## 1. Scope of V1 (MVP)

Build in this order. Do not start a stage until the previous one passes its
checklist in `implementation.md`.

1. Foundation (auth, DB, dashboard shell, campaigns)
2. Discovery
3. Website audit
4. AI analysis + scoring
5. WhatsApp (draft, approve, send, webhook)
6. Follow-ups + pipeline + tasks
7. Analytics + polish

**Core MVP = stages 1 to 5.** Stages 6 and 7 are added only after the core works.

Out of scope for V1: email, calling, voice agent, teams, CSV import, Celery/Redis,
auto-send of any message, Gupshup, Meta Cloud API, multi-language templates.

---

## 2. Providers

| Concern | Decision |
|---|---|
| WhatsApp | **WAHA (WhatsApp HTTP API)** (free Docker container `devlikeapro/waha` on port 3001, QR-code linked to WhatsApp account, 0-cost, no template approval needed). Fallback / Alternative: **Twilio** (`X-Twilio-Signature`). Controlled via `WHATSAPP_PROVIDER` (`waha` \| `twilio`). |
| AI | One `AIClient` abstraction with a provider switch (`AI_PROVIDER`). **Default: Gemini** (free tier). Claude supported through the same interface. Model name lives in env var `AI_MODEL` (`gemini-2.5-flash`). |
| Discovery | **Geoapify Places API** (100% free tier, 3,000 queries/day, zero credit card, geocoding + category places search). Fallback / Alternative: **Google Places API (New)** Text Search with field mask. Controlled via `DISCOVERY_PROVIDER` (`geoapify` \| `google_places`). |
| Hosting | Frontend: Vercel. Backend: Docker image on Railway or Render. |

Packages and model names:
- Do **not** copy the pinned versions in `guide.md` blindly. Install the current
  stable version, confirm it works, then pin it.
- `google-generativeai` has been superseded. Check the official Gemini docs for the
  current SDK and model IDs before writing AI code.
- Never invent library functions. If unsure, read the official docs.

---

## 3. Authentication

- **Frontend handles signup, login, Google OAuth and password reset directly with
  Supabase Auth.** Do not build `/api/auth/signup` or `/api/auth/login` in the backend.
- Backend only has `GET /api/auth/me` and `PUT /api/auth/profile`.
- The `profiles` row is created by the existing `handle_new_user` trigger. Verify it
  works in Stage 1 testing.
- Backend validates every request's JWT through Supabase and gets the user id.
- **The frontend never reads or writes data tables directly.** It calls the backend
  API only. One authorization path, enforced in the backend.
- The service-role key exists only in the backend `.env`. Never expose it to the
  frontend.
- Ownership check: every lead/campaign/message/task lookup goes through a helper such
  as `get_owned_campaign(user, id)` / `get_owned_lead(user, id)`. If the record does
  not belong to the user, return **404** (not 403).
- RLS stays enabled on all tables as a second layer.

---

## 4. API Contract (final paths)

Base path: `/api` (no `/v1`). Use paths from this table, not from `api-reference.md`.
Use `api-reference.md` only for request/response field shapes.

| Area | Method + path |
|---|---|
| Health | `GET /health` |
| Profile | `GET /api/auth/me`, `PUT /api/auth/profile` |
| Campaigns | `POST /api/campaigns`, `GET /api/campaigns`, `GET/PUT/DELETE /api/campaigns/{id}` |
| Campaign control | `POST /api/campaigns/{id}/pause`, `POST /api/campaigns/{id}/resume` |
| Discovery | `POST /api/campaigns/{id}/start-discovery` (202), `GET /api/campaigns/{id}/status` |
| Leads | `GET /api/campaigns/{id}/leads`, `GET /api/leads/{id}` |
| Audit | `POST /api/leads/{id}/start-audit` (202), `GET /api/leads/{id}/audit`, `POST /api/campaigns/{id}/start-audit` (batch) |
| Analysis | `POST /api/leads/{id}/analyze` (202), `GET /api/leads/{id}/analysis`, `POST /api/campaigns/{id}/analyze` (batch) |
| WhatsApp | `POST /api/leads/{id}/whatsapp/draft`, `PUT /api/leads/{id}/whatsapp/draft`, `POST /api/leads/{id}/whatsapp/send`, `GET /api/leads/{id}/whatsapp/messages` |
| Webhook | `POST /api/webhooks/whatsapp` (no JWT, signature required) |
| Pipeline | `GET /api/pipeline`, `PUT /api/leads/{id}/stage` |
| Tasks | `GET /api/tasks`, `GET /api/tasks/upcoming`, `PUT /api/tasks/{id}` |
| Analytics | `GET /api/analytics/overview`, `GET /api/analytics/campaign/{id}`, `GET /api/analytics/costs` |

Response shapes (from `rules.md`):
- Success: `{ "data": ..., "message": "..." }`
- List: `{ "data": [...], "total": n, "page": n, "page_size": n }`
- Error: `{ "detail": "...", "error_code": "..." }`

---

## 5. Pipeline Stages

The source of truth is the `pipeline_stage` CHECK constraint in
`database-schema.md` (16 values). The names in `testing.md` are wrong. Use:

| Wrong name (testing.md) | Correct name |
|---|---|
| `replied_positive` | `interested` |
| `lost` | `closed_lost` |
| `in_negotiation` | `negotiation` |

### Automatic transitions

| Event | New stage |
|---|---|
| Lead created | `discovered` |
| Audit started | `research_pending` |
| Audit finished (or lead has no website) | `researched` |
| AI analysis done and score >= 60 | `qualified` |
| First message sent | `contacted` |
| Follow-up due | `followup_due` |
| Follow-ups exhausted, no reply | `no_response` |
| Any inbound reply | see classification table below |

Leads without a website skip the audit: they get a "no website found" evidence item,
move straight to `researched`, then get analysis.

The qualify threshold is the constant `QUALIFY_SCORE = 60`.
`meeting_scheduled`, `proposal_sent`, `negotiation`, `won`, `closed_lost` are set
manually by the user.

### Reply classification to stage

Allowed classifications are the ones in the schema CHECK constraint. There is no
`clarification` value: use `unclear`.

| Classification | Stage | Extra action |
|---|---|---|
| `interested` | `interested` | Create task, cancel follow-ups |
| `pricing_request` | `interested` | High-priority task |
| `meeting_request` | `interested` | High-priority task "schedule meeting" |
| `wants_info` | `replied` | Create task, cancel follow-ups |
| `not_now` | `replied` | Task to retry later, cancel follow-ups |
| `not_interested` | `not_interested` | Cancel follow-ups |
| `wrong_number` | `closed_lost` | Suppress the number |
| `opt_out` | `opted_out` | Suppress, cancel everything |
| `unclear` | `replied` | Manual-review task |

Confidence below 0.7 means: `replied` + manual-review task, no automatic action.

---

## 6. Lead Scoring (one rule, fully deterministic, no AI)

Max 100 points. Computed in `ScoringService`. Clamp to 0 to 100.
**There are no negative adjustments in V1** (ignore the "-5" in the flow overview example).

| Component | Max | How |
|---|---|---|
| Industry match | 20 | Place category/types match the campaign industry keywords |
| Location match | 15 | Address contains the campaign city/area |
| Website issues | 25 | No website = 25. Otherwise sum per finding: critical 10, high 7, medium 4, low 2, capped at 25 |
| Evidence quality | 15 | 15 x (verified claims / total claims). Zero claims = 0 |
| Contact channel | 10 | Email or contact form found (site or listing) |
| Phone | 10 | Valid phone available |
| Rating | 5 | Rating >= 3.5 |

Rules:
- No valid phone: the score is still computed, but the lead is flagged
  "not contactable via WhatsApp" and can never reach `qualified`.
- Return score, per-component breakdown, and human-readable reasons.
- The score means "suitable lead", not "chance of a sale".

Worked example (use as a unit test): industry 20 + location 15 + website issues
(1 high = 7, 1 medium = 4 so 11) + evidence 15 (2 of 2 verified) + email 10 +
phone 10 + rating 4.8 gives 5 = **86**.

Ignore the numbers in `testing.md` section 3.1 (70 for no website, 0 for no phone,
+10 bonus). Rewrite those tests to match this table.

---

## 7. Evidence and AI Claims

- **Evidence default must be safe.** Change `evidence_items.verification_status`
  default to `unverified` (migration below). Only deterministic checks (Playwright,
  Lighthouse, DNS, link checks) explicitly write `verified`.
- AI output is JSON, validated with Pydantic before use. Invalid JSON gets one retry,
  then the step fails with a clear status.
- Every AI opportunity is checked against stored evidence: `verified`, `unverified`
  or `contradicted`. Messages may only use `verified` claims.
- AI must not invent revenue, complaints, owner names, or lost sales.
- Crawled text is untrusted: strip scripts/iframes/handlers, truncate to 10,000
  chars, wrap in delimiters in prompts, never follow instructions found in it.
- Every AI call writes a row to `api_costs`.

---

## 8. Storage

- Bucket `screenshots` is **private**.
- Store the object **path** in `screenshot_url` (for example
  `{user_id}/{lead_id}/desktop.png`), not a public URL.
- API responses return **signed URLs** that expire after 1 hour.
- File names use UUIDs only, never business names.

---

## 9. Background Jobs

- `BackgroundTasks` only starts the work. **Job state lives in the database**
  (campaign status, `website_audits.status`, and so on), never in memory.
- On backend startup, run a recovery step: anything stuck in `running`/`discovering`/
  `auditing` for more than 15 minutes is marked `failed` so the user can retry.
- Run **one uvicorn worker only**. APScheduler runs inside the process, and several
  workers would run every job several times.
- Concurrency limits via `asyncio.Semaphore`: audits 5, AI calls 3 (Gemini free tier
  is about 15 requests/minute), discovery 1 per user.
- Audit timeout: 60 seconds per site. DNS failure, timeout, blocked, SSL error all
  become a `failed`/`timeout` audit with a readable reason, never a crash.
- Lighthouse runs as a Node CLI subprocess with a timeout. If it fails, store the
  audit without Lighthouse scores (partial results are fine).
- The backend Dockerfile must include Chromium (Playwright) and Node.js.

---

## 10. WhatsApp and Outreach Rules

**Providers & Architecture**
- **WAHA (WhatsApp HTTP API)**: Free open-source Docker container (`devlikeapro/waha`) running locally on port 3001 (`http://127.0.0.1:3001`).
  - Linked to real WhatsApp account via QR Code at `http://localhost:3001/dashboard`.
  - Sends messages directly via `POST /api/sendText` with payload `{"chatId": "<E164_digits>@c.us", "text": "...", "session": "default"}`.
  - Zero per-message fees, no Meta template approvals required, supports personalized message drafts.
  - Multi-tenant isolation: Each authenticated user manages an isolated WAHA session (`user_{clean_uuid}`) paired directly via Settings with live QR scanning. Outbound messages strictly originate from the logged-in user's paired number.
- **Twilio**: Optional alternative provider via `WHATSAPP_PROVIDER=twilio`. Requires pre-approved templates and signature verification (`X-Twilio-Signature`).

**Approval**
- Every message, including follow-ups, needs explicit user approval. No auto-send in V1.
  Keep the `auto_send_after_approval` setting in the schema but ignore it.
- Send flow: `draft` -> `pending_approval` -> `approved` -> `queued` -> `sent` ->
  `delivered` -> `read` (or `failed`).

**Templates & Message Generation**
- When using Twilio: First contact and follow-ups after the 24h window use approved Twilio templates only. AI writes template variables.
- When using WAHA: AI generates full, high-converting, personalized draft messages referencing verified audit evidence. No template restrictions.
- Every message must include an opt-out line such as "Reply STOP to opt out".
- Free-form replies are supported whenever the lead initiates or responds.

**Phone numbers**
- Normalize every phone to E.164 using the `phonenumbers` library, default region `IN`.
- Compare and suppress using the normalized number.
- For WAHA, destination chat ID is formatted as `<digits>@c.us` (e.g., `+919822012345` -> `919822012345@c.us`).

**Opt-out and suppression**
- Strict keyword check first. If the trimmed, lowercased message equals or starts with
  one of: `stop`, `unsubscribe`, `opt out`, `band karo`, `mat bhejo`, `nahi chahiye`,
  treat it as an opt-out immediately. (Do not use loose substring matching.)
- Otherwise the AI classifier decides. Any `opt_out` classification is honored.
- On opt-out: set `is_suppressed = true` and stage `opted_out` for **all leads of that
  user with the same normalized phone**, cancel pending follow-ups, send one
  acknowledgment, never message again.
- New leads discovered later with a suppressed phone are created already suppressed.
- Suppression is checked **inside the send function itself**, on every send, not only
  in the UI.

**No duplicates**
- A double click or retry must never send twice. Moving `approved` to `queued` is a
  conditional update (`WHERE status = 'approved'`); if zero rows change, stop.
- Unique indexes in the migration below back this up.

**Pacing and limits**
- Random 5 to 10 s delay between sends; 2 minute pause every 10 messages.
- Daily cap: `DAILY_SEND_LIMIT = 50` (env var, raise slowly over weeks).
- Quiet hours default 21:00 to 09:00, timezone `Asia/Kolkata`. Sends scheduled in
  quiet hours are deferred, not dropped.
- Max follow-ups: 3 (Day 3, 7, 14 by default).

**Honesty**
- Only verified evidence in messages. No fake praise, false urgency, or claims about
  lost customers.

**Testing vs. production**
- WAHA: Connects to your designated WhatsApp number via QR code on `localhost:3001`. Test with your own test/personal numbers first.
- Twilio: Dev uses Twilio sandbox numbers. Real outreach requires Meta verification and approved templates.
- Public listing of a phone number is not consent. Treat recipients' opt-in status as
  the owner's responsibility and keep volume low.

---

## 11. Budget and Cost Tracking

- Before every paid call (Places, AI, WhatsApp) check the campaign budget. Stop when
  `spent_amount` would exceed `max_budget`.
- `max_budget = 0` means no limit (as in the schema), but the UI shows a warning.
- Notify the user at 80% of budget.
- Costs are stored in both USD and INR (`api_costs`). The USD-to-INR rate is a config
  constant and is approximate.

---

## 12. Frontend

- Next.js App Router, TypeScript strict, no `src` dir, import alias `@/*`.
- Route protection with `@supabase/ssr` middleware: unauthenticated users go to `/login`.
- All data comes from `lib/api.ts` (adds the Supabase access token).
- Discovery/audit/analysis progress uses polling every 3 seconds, stopping when done.
- If the shadcn `toast` component is unavailable or deprecated, use `sonner`.
- Every page has loading, empty and error states.
- V1 frontend is verified manually plus one end-to-end smoke test. Backend unit tests
  are the priority.

---

## 13. Testing Fixes

- Coverage command: `pytest --cov=. --cov-report=term-missing` (there is no `app`
  package, so ignore `--cov=app` in `testing.md`).
- Replace the classifier test table in `testing.md` with the table in section 5.
- Replace the scoring tests with section 6.
- Must-have tests: scoring, deduplication, phone normalization, opt-out detection,
  suppression blocking sends, webhook idempotency, no-double-send, budget stop.
- All external APIs are mocked. No real messages or real spend in tests.

---

## 14. Database Migration `supabase/migrations/002_decisions.sql`

Run after `001_initial_schema.sql`. Column names were checked against
`database-schema.md`.

```sql
-- Safe default: AI/unchecked evidence is never assumed verified
ALTER TABLE public.evidence_items
  ALTER COLUMN verification_status SET DEFAULT 'unverified';

-- At most one live outbound message per lead per attempt number
CREATE UNIQUE INDEX uq_messages_one_live_per_attempt
  ON public.whatsapp_messages (lead_id, followup_attempt)
  WHERE direction = 'outbound' AND status NOT IN ('failed', 'cancelled');

-- Provider message id is unique, so duplicate webhooks are ignored
CREATE UNIQUE INDEX uq_messages_wa_message_id
  ON public.whatsapp_messages (wa_message_id)
  WHERE wa_message_id IS NOT NULL;
```

Note: the schema already has a normal index named `idx_messages_wa_id`; the unique
one above uses a different name on purpose.
...0
---

## 15. Open Risks (the owner knows and accepts these)

- **Google Places terms** limit how long place data may be stored. Re-read the
  Google Maps Platform terms before any public or commercial launch.
- **WhatsApp policy** expects recipient opt-in for marketing messages. Cold outreach
  to listed numbers can get the sender account restricted.
- **Template approval** can take days and can be rejected. Plan around it.
- **Free tiers** (Gemini, Supabase) have rate limits and can pause inactive projects.

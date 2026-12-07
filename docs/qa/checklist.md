# SignalForge AI — Phase 1 Complete QA Inventory Checklist

Generated prior to any code changes. Baseline git checkpoint commit: `bc5b595`.

---

## 1. Routes & Pages

| Route | Source File | Auth Requirement | Expected Behavior |
|---|---|---|---|
| `/` | `frontend/app/page.tsx` | Public | Marketing landing page (`SignalForge`) with hero, 4-step workflow (`#workflow`), platform showcase (`#product`), category cards, safeguards (`#safeguards`), CTA banner, and footer. Links to `/login`, `/signup`, `/today`. |
| `/login` | `frontend/app/(auth)/login/page.tsx` | Public (auth users redirected to `/today` by middleware) | Strictly Light Mode centered auth card. Email + password login via Supabase Auth (`signInWithPassword`), show/hide password toggle, forgot-password link, redirect to `redirectedFrom` or `/today`. |
| `/signup` | `frontend/app/(auth)/signup/page.tsx` | Public (auth users redirected to `/today` by middleware) | Strictly Light Mode centered auth card. Full name, email, password (with live min 8 chars + min 1 number indicators), show/hide toggle, confirmation email step with "Resend email", or direct redirect to `/today`. |
| `/forgot-password` | **MISSING (404)** | Public | Linked from `/login` ("Forgot password?"), should render password reset request flow via Supabase Auth or link should be removed/handled cleanly. Currently returns Next.js 404. |
| `/auth/callback` | `frontend/app/auth/callback/route.ts` | Public | Exchanges `code` query param for Supabase session cookie via `exchangeCodeForSession`, redirects to sanitized `next` (should default to `/today`, currently defaults to `/`). Redirects to `/login?error=...` on failure. |
| `/today` | `frontend/app/(dashboard)/today/page.tsx` | Protected (307 -> `/login` if unauth) | Work queue summary: 4 clickable queue metrics (`replies waiting`, `drafts to approve`, `follow-ups due`, `tasks overdue`), "Needs your attention" list (max 5 upcoming tasks), "Campaigns" summary table (max 5) or onboarding empty state, and "New campaign" primary CTA. |
| `/campaigns` | `frontend/app/(dashboard)/campaigns/page.tsx` | Protected | Lists user's campaigns in a table (Name, Industry, Location, Status badge, Leads, Last activity, Spend / Budget). Row click navigates to `/campaigns/[id]`. Includes empty state, error state with Retry, and "New campaign" button. |
| `/campaigns/new` | `frontend/app/(dashboard)/campaigns/new/page.tsx` | Protected | 4-section form ("1. Who to find", "2. What you offer", "3. What to look for", "4. Messaging and limits") with sticky footer ("Cancel", "Save draft", "Save & open campaign"). Validates inputs and `POST /api/campaigns`, optionally triggers `POST /api/campaigns/{id}/start-discovery`. |
| `/campaigns/[id]` | `frontend/app/(dashboard)/campaigns/[id]/page.tsx` | Protected | Breadcrumb, title + status badge, actions ("Start discovery" / "Discover more leads", "Batch audit", "Batch analyze", "Pause" / "Resume", `MoreVertical` dropdown -> "Delete campaign" modal with name confirmation), 4-column progress strip, Campaign parameters + Spend vs Budget bar, `DiscoveryProgress`, `LeadTable`. |
| `/leads/[id]` | `frontend/app/(dashboard)/leads/[id]/page.tsx` | Protected | Breadcrumb, business name (serif), stage chip, meta sub-line, "Start audit" / "Re-run audit" CTA, `ScoreLedger`, 4 tabs (`Audit`, `Analysis`, `WhatsApp`, `Tasks`), sticky right column (`Recommended next step` + `Contact information`), mobile sticky bottom bar (<1024px). |
| `/pipeline` | `frontend/app/(dashboard)/pipeline/page.tsx` | Protected | Pipeline Kanban board (`PipelineBoard` + `PipelineColumn` + `PipelineCard`), Refresh button, campaign filter dropdown, active lead counter, collapsible "Closed" rail, Undo move toast/bar, Won/Closed lost optional note dialog. |
| `/tasks` | `frontend/app/(dashboard)/tasks/page.tsx` | Protected | Grouped task workspace (`TaskList` + `TaskRow`) with priority filter buttons (`all`, `urgent`, `high`, `medium`, `low`), Overdue/Today/Upcoming/Completed (collapsible) groups, checkbox completion, and Snooze menu. |
| `/analytics` | `frontend/app/(dashboard)/analytics/page.tsx` | Protected | Campaign selector (`all` or specific campaign), date preset switcher (`All time`, `30 days`, `7 days`), 5 KPI cards, empty state when `!has_sent_messages`, or `FunnelChart` + `OutreachMetrics` + `CostBreakdown`. |
| `/templates` | `frontend/app/(dashboard)/templates/page.tsx` | Protected | Search input filtering WhatsApp template table, provider note banner, and template list with status badges (`Approved`, `Waiting for approval`, `Rejected`, `Draft`). |
| `/settings` | `frontend/app/(dashboard)/settings/page.tsx` | Protected | 3 tabs (`Profile`, `WhatsApp Connection`, `Suppression safeguards`) rendering `ProfileSettings`, `WhatsAppConnection`, and `SuppressionTable`. |

---

## 2. Layouts & Shell Components

| Component | Source File | Elements & Expected Behavior |
|---|---|---|
| `RootLayout` | `frontend/app/layout.tsx` | Loads Google Fonts `DM Sans` and `Manrope` via `<link>`, wraps children in `ThemeProvider` (`attribute="class"`, `defaultTheme="light"`, `enableSystem={false}`) and `TooltipProvider`. |
| `AuthLayout` | `frontend/app/(auth)/layout.tsx` | Forces `.light` class and `colorScheme: "light"` with `#f6faf7` background and `#10251a` text on `/login` and `/signup`. |
| `DashboardLayout` | `frontend/app/(dashboard)/layout.tsx` | Wraps dashboard routes in `<AppShell>`. |
| `AppShell` | `frontend/components/layout/AppShell.tsx` | Fetches user session via Supabase + `GET /api/auth/me`. Renders desktop/tablet `Sidebar` (`w-56` at >=1024px, `w-16` collapsed rail at 768-1023px), mobile `Sheet` drawer (<768px), `Header`, and scrollable `<main>`. |
| `Sidebar` | `frontend/components/layout/Sidebar.tsx` | Brand logo link to `/`, primary nav (`Today`, `Campaigns`, `Pipeline`, `Tasks`, `Analytics`), secondary nav (`Templates`, `Settings`). Active state highlighted via `usePathname()`. |
| `Header` | `frontend/components/layout/Header.tsx` | Mobile menu trigger button, dynamic page title, status/quota pills, Light/Dark theme toggle button (`Sun`/`Moon`), Notification bell dropdown (polls `GET /api/notifications` every 30s + visibilitychange, "Mark all read" `PUT /api/notifications/read-all`, item click `PUT /api/notifications/{id}/read`), User menu dropdown ("Settings & profile" -> `/settings`, "Sign out"). |

---

## 3. Feature Components & Interactive Controls Inventory

### 3.1 Landing Page (`frontend/app/page.tsx`)
- **Nav Links**: Brand logo (`/`), `#workflow`, `#product`, `#safeguards`, `Log in` (`/login`), `Create account` (`/signup`).
- **Hero Buttons**: `Explore platform` (`/today`), `Live demo` (`#product`).
- **Hero Visuals**: Stock `<img>` (`ASSET.hero`), floating glass `Website audit` card (radial gauge `34`), floating glass WhatsApp chat card with 3-dot CSS typing animation, `Every message reviewed by you first` badge.
- **Workflow Section (`#workflow`)**: 4 step cards (`01`..`04`) with `lucide-react` icons (`MapPin`, `Zap`, `MessageCircle`, `TrendingUp`).
- **Platform Showcase (`#product`)**: 3 checkmark rows + device mockup (browser preview `"Aster Dental Studio"` + phone WhatsApp preview `"Aster Dental"`).
- **Category Bento Cards**: 3 stock `<img>` cards (`ASSET.dental`, `ASSET.salon`, `ASSET.cafe`) with hover zoom.
- **Safeguards (`#safeguards`)**: 2 safeguard cards (`One-click human approval`, `Zero-ban WhatsApp dispatch`).
- **CTA & Footer**: `Explore SignalForge` (`/signup`), footer links (`#workflow`, `#safeguards`, `/login`).

### 3.2 Auth Pages (`login/page.tsx`, `signup/page.tsx`)
- **Login Form**: `email` input, `password` input with `Eye`/`EyeOff` show/hide toggle, `Forgot password?` link (`/forgot-password`), `Sign in` submit button (loading spinner `"Signing in..."`), `Create account` link (`/signup`), `← Back to site` + Logo links (`/`).
- **Signup Form**: `fullName` input, `email` input, `password` input with `Eye`/`EyeOff` toggle and real-time checklist (`At least 8 characters`, `At least 1 number`), `Create account` submit button (disabled until criteria met & during loading), `Sign in` link (`/login`).
- **Signup Confirmation Step**: Shown when `data.user && !data.session`: displays email, `Resend email` button (`supabase.auth.resend`), `Return to sign in` link (`/login`).

### 3.3 Today (`today/page.tsx`)
- **Header**: Page heading + `New campaign` button (`/campaigns/new`).
- **4 Work Queue Links**: `replies waiting` (`/pipeline`), `drafts to approve` (`/tasks`), `follow-ups due` (`/pipeline`), `tasks overdue` (`/tasks`). Shows skeleton squares while `isLoading`.
- **Needs Your Attention**: `View all (N)` link (`/tasks`), up to 5 upcoming task rows with `getTaskTypeChip` badge, overdue icon/red date, and `Open` (`/leads/{lead_id}`) or `View` (`/tasks`) link.
- **Campaigns Summary**: `View all (N)` link (`/campaigns`), onboarding card (`Create your first campaign` -> `/campaigns/new`) when empty, or 5-row clickable table (`router.push(/campaigns/{id})`).

### 3.4 Campaigns List & Creation (`campaigns/page.tsx`, `campaigns/new/page.tsx`)
- **Campaigns List**: `New campaign` CTA, error banner with `Retry` button, loading skeleton rows, empty state (`New campaign`), clickable rows navigating to `/campaigns/{id}`, status badges (`draft`, `discovering`, `discovery_complete`, `auditing`, `active`, `paused`, `completed`), budget formatting (`₹X / ₹Y` or `No cap`).
- **New Campaign Form**:
  - Link: `Back to campaigns` (`/campaigns`).
  - Inputs: Campaign name (`#camp-name`), Industry `<select>` (`#camp-industry`, 19 templates + Custom; auto-populates `#camp-keywords`), Location (`#camp-location`), Custom industry (`#camp-custom-industry` when `custom`), Industry template summary box, Additional search keywords (`#camp-keywords`), Target leads (`#camp-target-leads` 1-500), Min rating (`#camp-min-rating`), Service offering `<select>` (`#camp-service`) + Custom service (`#camp-custom-service`), 6 Opportunity Signal checkboxes (`STANDARD_OPPORTUNITY_SIGNALS`), Follow-up gap (`#camp-gap` 1-30), Max follow-ups (`#camp-max-followups` 0-5), Quiet hours start/end (`#camp-quiet-start`, `#camp-quiet-end` HH:MM), Max budget (`#camp-budget` with caution warning when `<= 0`).
  - Sticky Footer: `Cancel` (`/campaigns`), `Save draft` (`startDiscoveryImmediately=false`), `Save & open campaign` (`startDiscoveryImmediately=true`).

### 3.5 Campaign Detail & Discovery & Lead Table (`campaigns/[id]/page.tsx`, `DiscoveryProgress.tsx`, `LeadTable.tsx`)
- **Header & Controls**: Breadcrumb (`Campaigns / {name}`), Status badge, `Start discovery` / `Discover more leads` (`POST /api/campaigns/{id}/start-discovery`), `Batch audit` (`POST /api/campaigns/{id}/start-audit`), `Batch analyze` (`POST /api/campaigns/{id}/analyze`), `Pause` / `Resume` (`POST /api/campaigns/{id}/pause|resume`), Kebab menu -> `Delete campaign` dialog (requires exact campaign name match, calls `DELETE /api/campaigns/{id}`).
- **DiscoveryProgress**: Polls `GET /api/campaigns/{id}/status` every 3s while `status === "discovering"`. Displays budget warning banner when `is_near_budget`, lead target progress bar, queries progress bar, and API cost.
- **LeadTable**:
  - Search input (`Search by business name...`, 300ms debounce, clear `×` button).
  - Filters: Stage `<select>`, Website `<select>`, Phone `<select>`, Fit Score `<select>`, `Reset` button.
  - Sortable headers: `Business`, `Rating`, `Fit score` (default `fit_score desc`).
  - Rows: Click navigates to `/leads/{id}`. Website `<a target="_blank" rel="noopener noreferrer">` stops propagation. Score bar with 60% tick mark.
  - Pagination: `Showing X to Y of Z leads`, Rows per page `<select>` (`25`, `50`), Previous/Next page buttons.

### 3.6 Lead Detail Workspace (`leads/[id]/page.tsx`, `ScoreLedger.tsx`, `AuditReport.tsx`, `FindingsList.tsx`, `EvidenceDrawer.tsx`, `LighthouseScores.tsx`, `ScreenshotViewer.tsx`, `AIAnalysis.tsx`, `WhatsAppChat.tsx`, `MessageDraftEditor.tsx`)
- **Lead Header**: Breadcrumb (`Campaigns / {campaignName} / {business_name}`), Serif title, Stage chip, Sub-line (category, city/state, rating, external website link, phone), Header CTA (`Start audit` / `Re-run audit` / `Audit running...`).
- **ScoreLedger**: Total fit score (`0-100`), progress bar with `60` qualify tick line, "Not contactable via WhatsApp" warning if `!hasPhone`, 7 breakdown rows with expandable plain-language reasons toggle.
- **Tabs**: `Audit`, `Analysis`, `WhatsApp`, `Tasks` (native `<button>` tabs).
- **Audit Tab (`AuditReport`)**: Handles 4 states (no website, auditing/running, no audit yet with `Start audit`, failed/timeout with `Retry audit`, completed). Renders `LighthouseScores`, `ScreenshotViewer` (desktop + mobile click-to-enlarge `Dialog`), and `FindingsList` (left severity border, verification badge, `View` button opening `EvidenceDrawer` right `Sheet`).
- **Analysis Tab (`AIAnalysis`)**: Loading skeleton, empty state (`Run analysis`), populated state (Low confidence alert if `low`, serif Business summary with `"Written by AI from the audit results"` + `Re-run` button, Established strengths, Identified opportunities with verification badges + evidence/impact/recommendation, Recommended service & pitch angle, token/cost footer). Polls every 2s up to 10 attempts when triggered.
- **WhatsApp Tab (`WhatsAppChat` + `MessageDraftEditor`)**: `Refresh` button, 24-hour service window banner, scrollable chronological chat thread with outbound delivery status (`sent`/`delivered`/`read`/`failed`) and inbound AI classification badges + `"Needs your review"` (<0.6), Opt-out suppression lock banner, or `Generate outreach draft` CTA. `MessageDraftEditor`: edit/preview toggle, char counter (`0/2000`), quiet hours override checkbox (`isIndianQuietHours`), cited evidence chips, `Regenerate options` + custom instructions input + `Run rewrite`, `Save draft`, `Approve and send` -> inline confirmation dialog enforcing `"STOP"` opt-out line check -> `PUT /api/leads/{id}/whatsapp/draft` + `POST /api/leads/{id}/whatsapp/send`.
- **Tasks Tab**: Lead-scoped task list using `TaskRow` (`GET /api/tasks?lead_id={id}`, `PUT /api/tasks/{id}`).
- **Right Sticky Column & Mobile Bottom Bar**: `Recommended next step` action card + `Contact information` card (`tel:`, `mailto:`, website, Google Maps link).

### 3.7 Pipeline Board (`pipeline/page.tsx`, `PipelineBoard.tsx`, `PipelineColumn.tsx`, `PipelineCard.tsx`)
- **Toolbar**: Campaign filter `<select>`, active leads counter, `Refresh` button, `Closed (N) >` toggle button for collapsed closed rail.
- **Columns**: 9 active (`qualified`, `contacted`, `followup_due`, `replied`, `interested`, `meeting_scheduled`, `proposal_sent`, `negotiation`, `won`) + 4 closed (`not_interested`, `no_response`, `closed_lost`, `opted_out`). Automated stages show lock tooltip; manual stages accept HTML5 drag-and-drop.
- **Cards**: Clickable link to `/leads/{id}`, 3-dot `Move to stage` accessible dropdown menu (keyboard/touch alternative), fit score badge, activity date, opted-out lock indicator.
- **Interactions**: Dropping/moving to `won` or `closed_lost` opens note `Dialog`. Moving shows Undo toast/banner.

### 3.8 Tasks (`tasks/page.tsx`, `TaskList.tsx`, `TaskRow.tsx`)
- **Header**: `Tasks` title + `Refresh` button.
- **Priority Filter**: `all`, `urgent`, `high`, `medium`, `low` buttons + open task count.
- **Groups**: `Overdue`, `Today`, `Upcoming`, `Completed` (collapsible accordion).
- **TaskRow**: Completion checkbox (`PUT /api/tasks/{id}`), title, linked lead link (`/leads/{id}`), campaign name, due date/time + overdue icon, priority badge, 3-dot Snooze menu (`Later today`, `Tomorrow`, `Next week`).

### 3.9 Analytics (`analytics/page.tsx`, `FunnelChart.tsx`, `OutreachMetrics.tsx`, `CostBreakdown.tsx`)
- **Controls**: Campaign selector `<select>` + Date preset buttons (`All time`, `30 days`, `7 days`).
- **Views**: 5 KPI summary cards (`Leads found`, `Qualified leads`, `Messages sent`, `Deals won`, `Total spend`), empty state if `!has_sent_messages`, or `FunnelChart` (horizontal bars + accessible summary table), `OutreachMetrics` (6 stat cards + 3 progress bars), `CostBreakdown` (3 unit economics cards + service breakdown table in INR/USD).

### 3.10 Templates (`templates/page.tsx`) & Settings (`settings/page.tsx`)
- **Templates**: Provider note banner, search input (`Filter templates...`), table of 5 template records.
- **Settings**: 3 tabs:
  - `ProfileSettings`: `GET /api/auth/me`, read-only email, timezone, full name, company name, WhatsApp sender number (E.164 validation), services offered tag editor (add via Enter or button, remove via `X`), `Save profile` (`PUT /api/auth/profile`).
  - `WhatsAppConnection`: Real-time WAHA status (`GET /api/whatsapp/session/status`), start/QR (`POST /api/whatsapp/session/start`, `GET /api/whatsapp/session/qr`, 2s polling), disconnect (`POST /api/whatsapp/session/logout` with `window.confirm()`), bridge offline fallback with `Retry Connection Check`.
  - `SuppressionTable`: Search input + button + clear (`GET /api/settings/suppression-list`), paginated read-only table of opted-out phones (`tel:` link), business, campaign, reason, opted-out date.

---

## 4. Backend Endpoints Called by Frontend vs Available Endpoints

| Frontend Call | Backend Route | Notes / Alignment |
|---|---|---|
| `GET /api/auth/me` | `GET /api/auth/me` | Exists (`backend/routers/auth.py`). |
| `PUT /api/auth/profile` | `PUT /api/auth/profile` | Exists (`backend/routers/auth.py`). |
| `GET /api/campaigns`, `POST /api/campaigns` | `GET /api/campaigns`, `POST /api/campaigns` | Exists (`backend/routers/campaigns.py`). |
| `GET/PUT/DELETE /api/campaigns/{id}` | `GET/PUT/DELETE /api/campaigns/{id}` | Exists (`backend/routers/campaigns.py`). Note: `PUT` edit UI not exposed on Campaign Detail despite `docs/UI-UX.md §6.5` mentioning `edit`. |
| `POST /api/campaigns/{id}/pause|resume` | `POST /api/campaigns/{id}/pause|resume` | Exists (`backend/routers/campaigns.py`). |
| `POST /api/campaigns/{id}/start-discovery` | `POST /api/campaigns/{id}/start-discovery` | Exists (`backend/routers/campaigns.py`). |
| `GET /api/campaigns/{id}/status` | `GET /api/campaigns/{id}/status` | Exists (`backend/routers/campaigns.py`). |
| `POST /api/campaigns/{id}/start-audit` | `POST /api/campaigns/{id}/start-audit` | Exists (`backend/routers/campaigns.py`). |
| `POST /api/campaigns/{id}/analyze` | `POST /api/campaigns/{id}/analyze` | Exists (`backend/routers/campaigns.py`). |
| `GET /api/campaigns/{id}/leads` | `GET /api/campaigns/{id}/leads` | Exists (`backend/routers/leads.py`). |
| `GET /api/leads/{id}` | `GET /api/leads/{id}` | Exists (`backend/routers/leads.py`). |
| `POST /api/leads/{id}/start-audit` | `POST /api/leads/{id}/start-audit` | Exists (`backend/routers/leads.py`). |
| `GET /api/leads/{id}/audit` | `GET /api/leads/{id}/audit` | Exists (`backend/routers/leads.py`). |
| `POST /api/leads/{id}/analyze` | `POST /api/leads/{id}/analyze` | Exists (`backend/routers/leads.py`). |
| `GET /api/leads/{id}/analysis` | `GET /api/leads/{id}/analysis` | Exists (`backend/routers/leads.py`). |
| `POST/GET/PUT /api/leads/{id}/whatsapp/draft` | `POST/GET/PUT /api/leads/{id}/whatsapp/draft` | Exists (`backend/routers/whatsapp.py`). |
| `POST /api/leads/{id}/whatsapp/send` | `POST /api/leads/{id}/whatsapp/send` | Exists (`backend/routers/whatsapp.py`). |
| `GET /api/leads/{id}/whatsapp/messages` | `GET /api/leads/{id}/whatsapp/messages` | Exists (`backend/routers/whatsapp.py`). |
| `GET /api/whatsapp/session/status` | `GET /api/whatsapp/session/status` | Exists (`backend/routers/whatsapp.py`). |
| `POST /api/whatsapp/session/start` | `POST /api/whatsapp/session/start` | Exists (`backend/routers/whatsapp.py`). |
| `GET /api/whatsapp/session/qr` | `GET /api/whatsapp/session/qr` | Exists (`backend/routers/whatsapp.py`). |
| `POST /api/whatsapp/session/logout` | `POST /api/whatsapp/session/logout` | Exists (`backend/routers/whatsapp.py`). |
| `GET /api/pipeline`, `PUT /api/leads/{id}/stage` | `GET /api/pipeline`, `PUT /api/leads/{id}/stage` | Exists (`backend/routers/pipeline.py`). |
| `GET /api/tasks`, `GET /api/tasks/upcoming`, `PUT /api/tasks/{id}` | `GET /api/tasks`, `GET /api/tasks/upcoming`, `PUT /api/tasks/{id}` | Exists (`backend/routers/tasks.py`). |
| `GET /api/analytics/overview`, `GET /api/analytics/campaign/{id}` | `GET /api/analytics/overview`, `GET /api/analytics/campaign/{id}` | Exists (`backend/routers/analytics.py`). |
| `GET /api/notifications`, `PUT /api/notifications/read-all`, `PUT /api/notifications/{id}/read` | Same paths | Exists (`backend/routers/notifications.py`). |
| `GET /api/settings/suppression-list` | `GET /api/settings/suppression-list` | Exists (`backend/routers/settings.py`). |

---

## 5. Fake / No-Backend / Decorative UI Features Found (Defects Unless Approved)

1. **Header Static Status & Quota Pills** (`frontend/components/layout/Header.tsx` lines 206-215):
   - `"WAHA Active"` pill is permanently hardcoded to green/active regardless of actual WAHA connection state from `/api/whatsapp/session/status`.
   - `"Today 18 / 50"` daily quota counter is permanently hardcoded to `18 / 50` with no backend API backing it.
2. **Templates Page Hardcoded Array** (`frontend/app/(dashboard)/templates/page.tsx` lines 19-60):
   - `DEFAULT_TEMPLATES` is a hardcoded static client array (`initial_outreach_pitch`, `gentle_followup_reminder`, `value_add_mockup_offer`, `quarterly_reengagement`, `free_audit_summary`) with hardcoded statuses and dates (`2026-10-25`..`2026-11-02`). No `/api/templates` endpoint exists in the backend.
3. **Campaign Detail Hardcoded Zero Counts in Progress Strip** (`frontend/app/(dashboard)/campaigns/[id]/page.tsx` lines 541-576):
   - Progress strip displays static `0 of {total_leads_found}` for Audit, `0 scored` for Analysis, and `0 generated` for Drafts instead of fetching or computing real counts from the backend.
4. **Landing Page Sample/Mockup Content & Unused Decorative CSS** (`frontend/app/page.tsx`, `frontend/app/globals.css`):
   - `frontend/app/page.tsx` uses made-up clinic names/metrics (`"Dr. Mehta Dental"`, `"Aster Dental Studio · Bandra West"`, `"Performance 34"`, `"SEO Score 62"`, `"First Paint 4.2s"`), generic `"A/R/M"` avatars, `"● WhatsApp live"` status badge, and 4 external Unsplash stock `<img>` URLs.
   - `frontend/app/globals.css` contains `.qr-pattern` decorative CSS rules (not currently used on the landing page, dead CSS from prototype).
5. **Broken `/forgot-password` Link** (`frontend/app/(auth)/login/page.tsx` line 136):
   - Visible link to `/forgot-password` has no corresponding page (`app/(auth)/forgot-password/page.tsx` does not exist -> 404).

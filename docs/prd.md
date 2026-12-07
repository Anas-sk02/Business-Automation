# SignalForge AI — Product Requirements Document (PRD)

## Product Name
SignalForge AI

## Product Type
B2B SaaS Web Application — Business Intelligence, Lead Generation & WhatsApp Outreach Platform

## Version
1.0 (MVP)

---

## 1. User Personas

### Persona 1: Anas — Freelance Web Developer
- **Age:** 22-28
- **Tech Level:** High
- **Goal:** Find local businesses with bad websites and pitch redesign services
- **Pain:** Spends 3-4 hours daily searching Google Maps, checking websites manually, writing WhatsApp messages one by one
- **Needs:** Automated discovery, website audit reports, personalized WhatsApp outreach
- **Budget:** ₹2,000-5,000/month for tools

### Persona 2: Riya — Digital Marketing Agency Owner
- **Age:** 28-35
- **Tech Level:** Medium
- **Goal:** Find businesses that need SEO, social media, and website services
- **Pain:** Team manually researches 20 businesses/day, very slow
- **Needs:** Bulk discovery, automated audit, quick outreach, pipeline management
- **Budget:** ₹5,000-15,000/month for tools

### Persona 3: Vikram — AI Automation Agency
- **Age:** 25-32
- **Tech Level:** Very High
- **Goal:** Find businesses that could benefit from AI chatbots, workflow automation
- **Pain:** Hard to identify which businesses actually need automation
- **Needs:** Evidence-based analysis showing what's missing in their digital presence
- **Budget:** ₹10,000-25,000/month for tools

---

## 2. Feature Requirements

### F1: Authentication & User Management
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F1.1 | Email/Password signup | Supabase Auth, email verification |
| F1.2 | Google OAuth login | One-click Google login |
| F1.3 | User profile | Name, company name, WhatsApp number, service descriptions |
| F1.4 | Session management | JWT tokens, auto-refresh, secure logout |
| F1.5 | Password reset | Email-based password reset flow |

### F2: Campaign Management
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F2.1 | Create campaign | Form with industry, location, service, signals, WhatsApp settings |
| F2.2 | Industry selection | Pre-loaded templates (19+) + custom text input |
| F2.3 | Location input | City, area, state — free text with suggestions |
| F2.4 | Service selection | Dropdown: website dev, redesign, app dev, AI automation, digital marketing, etc. |
| F2.5 | Opportunity signals | Checkboxes: no website, mobile issues, missing form, poor performance, etc. |
| F2.6 | WhatsApp settings | Follow-up gap, max attempts, quiet hours, auto-send toggle |
| F2.7 | Campaign list | Table with name, industry, location, status, lead count, progress |
| F2.8 | Campaign status | Draft, Discovering, Discovery Complete, Active, Paused, Completed |
| F2.9 | Edit campaign | Update settings before or during campaign |
| F2.10 | Pause/Resume campaign | Stop all outreach, resume later |
| F2.11 | Campaign budget | Set max API spend per campaign |

### F3: Business Discovery
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F3.1 | Google Places search | Text Search API with industry + location queries |
| F3.2 | Smart query generation | AI generates 4-8 query variations per campaign |
| F3.3 | Multi-page results | Handle pagination (up to 60 results per query) |
| F3.4 | Data extraction | Name, address, phone, website, rating, reviews, category, hours |
| F3.5 | Deduplication | By place_id, phone, website domain, name+address similarity |
| F3.6 | Background processing | Non-blocking, runs in BackgroundTask |
| F3.7 | Progress tracking | Real-time count of leads found, percentage complete |
| F3.8 | Error handling | API timeout, rate limit, invalid response — retry with backoff |
| F3.9 | Cost tracking | Track number of API calls and estimated cost |
| F3.10 | Lead storage | Save all fields to leads table immediately |

### F4: Website Audit
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F4.1 | Playwright browser automation | Headless Chromium for page loading |
| F4.2 | Desktop screenshot | 1920x1080 viewport, full-page or above-fold |
| F4.3 | Mobile screenshot | 375x812 (iPhone-like) viewport |
| F4.4 | Mobile overflow detection | Check document.scrollWidth > viewport.width |
| F4.5 | Contact info detection | Find phone numbers, emails on page (regex) |
| F4.6 | Form detection | Find `<form>` elements, identify inquiry/contact forms |
| F4.7 | Social media link detection | Find Facebook, Instagram, LinkedIn, YouTube links |
| F4.8 | WhatsApp link detection | Find wa.me links or WhatsApp click-to-chat |
| F4.9 | Broken link check | Test all internal links, report 404s |
| F4.10 | Page metadata | Extract title, meta description, H1 headings |
| F4.11 | SSL check | Verify HTTPS, certificate validity |
| F4.12 | Load time measurement | Time from navigation start to load complete |
| F4.13 | Lighthouse audit | Performance, SEO, Accessibility, Best Practices scores |
| F4.14 | Industry-specific checks | Different checks per industry type |
| F4.15 | Evidence storage | Save each finding with evidence, screenshot ref, severity |
| F4.16 | Screenshot storage | Upload to Supabase Storage, store URL reference |
| F4.17 | Batch audit | Trigger audit for all leads in a campaign |
| F4.18 | Audit status | Pending, Running, Completed, Failed, Timeout |
| F4.19 | Error handling | DNS failure, timeout, blocked, SSL error — graceful handling |
| F4.20 | Audit timeout | Max 60 seconds per website, then mark as timeout |

### F5: AI Analysis
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F5.1 | Structured analysis | JSON output with summary, strengths, opportunities, recommendation |
| F5.2 | Industry context | Different analysis prompts per industry |
| F5.3 | Evidence grounding | AI must reference actual audit findings |
| F5.4 | Claim verification | Check each AI claim against stored evidence |
| F5.5 | Verification badges | Verified, Unverified, Contradicted status per claim |
| F5.6 | Confidence level | High/Medium/Low based on evidence quality |
| F5.7 | Pitch angle | Concise recommendation on how to approach this lead |
| F5.8 | Batch analysis | Auto-analyze all audited leads in campaign |
| F5.9 | No hallucination | Must not invent revenue, complaints, owner names, lost sales |

### F6: Lead Scoring
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F6.1 | Rule-based scoring | 100-point scale with weighted components |
| F6.2 | Score components | Industry match (20), location (15), website issues (25), evidence quality (15), contact available (10), phone available (10), rating (5) |
| F6.3 | Score breakdown | Show each component and its contribution |
| F6.4 | Score reasons | Human-readable reasons for the score |
| F6.5 | Configurable weights | Allow user to adjust scoring weights (future) |
| F6.6 | Auto-calculate | Score updates when audit or analysis completes |

### F7: WhatsApp Outreach
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F7.1 | Official API integration | Twilio or Gupshup WhatsApp Business API |
| F7.2 | Template messages | Pre-approved templates for initial outreach |
| F7.3 | Personalized drafts | AI generates message with evidence-based content |
| F7.4 | Message preview | Full preview before sending, editable |
| F7.5 | Approve & send | User clicks to approve and send |
| F7.6 | Delivery tracking | Sent, Delivered, Read status via webhooks |
| F7.7 | Reply reception | Incoming messages via webhook |
| F7.8 | Conversation view | Chat-style timeline with all messages |
| F7.9 | Reply classification | AI categorizes: interested, not interested, wants info, etc. |
| F7.10 | 24-hour window | After reply, send free-form messages within 24h |
| F7.11 | Opt-out handling | Detect "stop" requests, suppress immediately |
| F7.12 | Batch draft generation | Generate drafts for all qualified leads |

### F8: Follow-up Engine
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F8.1 | Scheduled follow-ups | Configurable delay (default: Day 3, Day 7, Day 14) |
| F8.2 | Auto-draft generation | Create follow-up draft when scheduled time arrives |
| F8.3 | Reply cancellation | Cancel follow-ups when lead replies |
| F8.4 | Max attempts | Stop after configured max (default: 3) |
| F8.5 | Quiet hours | No messages during configured quiet hours (default: 9pm-9am) |
| F8.6 | Duplicate prevention | Never send same message twice to same lead |
| F8.7 | Opt-out suppression | Never message opted-out leads |
| F8.8 | APScheduler | Hourly check for pending follow-ups |

### F9: Pipeline Management
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F9.1 | Pipeline stages | 16 stages from Discovered to Won/Lost/Opted Out |
| F9.2 | Kanban board | Visual board with draggable cards |
| F9.3 | Auto stage transitions | Stage changes on audit complete, message sent, reply received |
| F9.4 | Manual stage change | User can drag or select new stage |
| F9.5 | Lead detail page | Full view with all business info, audit, analysis, conversation |
| F9.6 | Call notes | Manual call outcome recording |
| F9.7 | Meeting tracking | Date, notes, follow-up actions |
| F9.8 | Task management | Create, complete, snooze tasks per lead |

### F10: Dashboard & Analytics
**Priority:** P1 (Should Have)

| ID | Requirement | Details |
|----|------------|---------|
| F10.1 | Dashboard home | Overview cards (total leads, contacted, replied, won) |
| F10.2 | Recent campaigns | List with status and quick stats |
| F10.3 | Upcoming tasks | Reminders, callbacks, follow-ups due |
| F10.4 | Discovery metrics | Found, unique, with website, with phone |
| F10.5 | Audit metrics | Completed, failed, findings by category |
| F10.6 | WhatsApp metrics | Sent, delivered, read, replied, reply rate |
| F10.7 | Pipeline metrics | Leads per stage, conversion rate, win rate |
| F10.8 | Cost metrics | API costs per campaign, cost per lead |
| F10.9 | Conversion funnel | Visual funnel chart |
| F10.10 | Notification center | In-app notifications for important events |

### F11: Lead Detail Page
**Priority:** P0 (Must Have)

| ID | Requirement | Details |
|----|------------|---------|
| F11.1 | Business header | Name, category, rating, location, phone, website link |
| F11.2 | Score display | Score badge with breakdown tooltip/section |
| F11.3 | AI analysis section | Summary, strengths, opportunities with verification badges |
| F11.4 | Audit results section | Lighthouse scores, screenshots (desktop + mobile), findings list |
| F11.5 | Evidence viewer | Click to see evidence details, screenshots, links |
| F11.6 | WhatsApp section | Conversation timeline, draft editor, send button |
| F11.7 | Pipeline stage | Dropdown to change stage |
| F11.8 | Tasks section | Related tasks with status and due dates |
| F11.9 | Activity log | Timeline of all actions on this lead |
| F11.10 | Call notes | Form to record call outcome |

---

## 3. User Stories

### Discovery
- As a user, I want to create a campaign for any industry and location, so I can find potential customers.
- As a user, I want the system to automatically search Google Places, so I don't have to manually search.
- As a user, I want to see discovery progress in real-time, so I know when it's done.
- As a user, I want duplicates removed automatically, so I don't waste time on repeat businesses.

### Website Audit
- As a user, I want each lead's website automatically audited, so I know what issues it has.
- As a user, I want to see desktop and mobile screenshots, so I can visually assess the website.
- As a user, I want Lighthouse scores, so I have objective performance data.
- As a user, I want industry-specific checks, so findings are relevant to the business type.

### AI Analysis
- As a user, I want AI to summarize the business and identify opportunities, so I don't have to analyze manually.
- As a user, I want every AI claim verified against evidence, so I can trust the analysis.
- As a user, I want a recommended service and pitch angle, so I know how to approach the lead.

### WhatsApp Outreach
- As a user, I want personalized WhatsApp messages generated automatically, so I save time.
- As a user, I want to preview and edit messages before sending, so I maintain quality.
- As a user, I want to see delivery status (sent, delivered, read), so I know my messages reached.
- As a user, I want replies to appear in the dashboard, so I manage conversations in one place.
- As a user, I want replies classified automatically, so I can prioritize interested leads.

### Follow-ups
- As a user, I want automatic follow-up scheduling, so leads don't fall through the cracks.
- As a user, I want follow-ups cancelled when a lead replies, so I don't annoy people.
- As a user, I want quiet hours enforced, so messages go out at appropriate times.

### Pipeline
- As a user, I want a Kanban board showing lead stages, so I can see my pipeline visually.
- As a user, I want stages to update automatically on events, so I don't have to manually track.
- As a user, I want to record call notes and meeting details, so everything is in one place.

### Analytics
- As a user, I want to see reply rates and conversion metrics, so I can measure effectiveness.
- As a user, I want to see cost per lead, so I can evaluate ROI.
- As a user, I want a conversion funnel, so I can identify where leads drop off.

---

## 4. Non-Functional Requirements

| Category | Requirement |
|----------|------------|
| **Performance** | Dashboard pages load in <2 seconds |
| **Performance** | API endpoints respond in <500ms |
| **Performance** | Website audit completes in <60 seconds per site |
| **Performance** | Discovery of 50 leads completes in <5 minutes |
| **Reliability** | No duplicate WhatsApp messages to same lead |
| **Reliability** | Webhook processing handles duplicates idempotently |
| **Reliability** | Background tasks retry on transient failures |
| **Security** | All API keys stored as environment variables |
| **Security** | User can only access their own data |
| **Security** | Webhook signatures validated |
| **Security** | Crawled website content treated as untrusted |
| **Usability** | Works on desktop browsers (Chrome, Firefox, Edge) |
| **Usability** | Responsive design (usable on tablet, not optimized for phone) |
| **Scalability** | Supports up to 10 concurrent campaigns per user |
| **Scalability** | Supports up to 500 leads per campaign |

---

## 5. Out of Scope (V1)

These features are explicitly NOT included in MVP:
- Email outreach
- Integrated calling (Twilio Voice)
- AI voice agent
- Team collaboration / multi-user workspaces
- Mobile app
- Celery / Redis for background jobs
- Lead import from CSV
- Browser extension
- White-label / multi-tenant
- Zapier / webhook integrations for external tools
- Multi-language WhatsApp templates

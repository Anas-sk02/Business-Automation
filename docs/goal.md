# SignalForge AI — Goals & Milestones

## Project Vision

Build a complete, evidence-driven AI business development platform that discovers businesses of any industry, understands their potential needs through real website analysis, communicates through WhatsApp with evidence-based personalization, manages replies and follow-ups intelligently, and measures the quality and cost of the entire process.

## Success Metrics

### Product Metrics
- User can create a campaign and discover 50+ businesses in under 5 minutes
- Website audit completes for a single site in under 60 seconds
- AI analysis generates accurate, evidence-backed reports with <5% unsupported claim rate
- Lead scoring correctly ranks high-opportunity leads above low-opportunity ones
- WhatsApp messages are delivered successfully with >95% delivery rate
- Reply classification accuracy >90%
- End-to-end flow (discover → audit → analyze → send) completes in under 30 minutes for 50 leads

### Business Metrics
- WhatsApp reply rate >15% (industry benchmark for personalized B2B outreach in India)
- Interested reply rate >5% of total sent
- Cost per qualified lead <₹25
- User can manage 5+ campaigns simultaneously without confusion

### Technical Metrics
- API response time <500ms for dashboard endpoints
- Background task completion tracking with real-time progress
- Zero duplicate messages sent to the same lead
- Webhook processing reliability >99%
- Database queries optimized (no N+1 queries, proper indexes)

## Development Milestones

### Milestone 1: Foundation ✦ Week 1
**Goal:** User can sign up, log in, see dashboard, create a campaign.

Deliverables:
- [ ] Supabase project configured (PostgreSQL, Auth, Storage)
- [ ] All database tables created with constraints and indexes
- [ ] FastAPI app running with health check endpoint
- [ ] All routers registered (empty handlers OK)
- [ ] Next.js app with Tailwind + shadcn/ui configured
- [ ] Login/Signup pages working with Supabase Auth
- [ ] Dashboard home page with layout (sidebar, header)
- [ ] Campaign creation form (all fields, saves to DB)
- [ ] Campaign list page
- [ ] Environment variables configured for all services

**Exit Criteria:** User creates an account, logs in, creates a campaign, sees it in the list.

### Milestone 2: Discovery Engine ✦ Week 2
**Goal:** User starts a campaign and businesses appear in the lead list.

Deliverables:
- [ ] Google Places API service module
- [ ] Smart query generation from industry + location
- [ ] Multi-query execution with pagination
- [ ] Deduplication by place_id, phone, website domain
- [ ] Lead storage in database
- [ ] BackgroundTask for discovery process
- [ ] Progress polling endpoint
- [ ] Lead list page with table, filters, search
- [ ] Discovery progress UI (progress bar, count)
- [ ] Error handling for API failures and rate limits

**Exit Criteria:** User creates campaign for "coaching institutes in Nagpur", clicks Start Discovery, sees 40+ businesses appear with names, addresses, phones, websites.

### Milestone 3: Website Audit ✦ Week 3
**Goal:** Each lead's website is audited and evidence is stored.

Deliverables:
- [ ] Playwright service for browser automation
- [ ] Desktop screenshot capture (1920x1080)
- [ ] Mobile screenshot capture (375x812)
- [ ] Mobile overflow detection
- [ ] Contact info detection (phone, email, forms)
- [ ] Broken link checking
- [ ] Page metadata extraction (title, description, headings)
- [ ] Industry-specific checks
- [ ] Lighthouse integration for performance/SEO scores
- [ ] Evidence item storage in database
- [ ] Screenshot storage in Supabase Storage
- [ ] Audit results display on lead detail page
- [ ] Batch audit trigger (audit all leads in campaign)
- [ ] Error handling for timeouts, blocked sites, DNS failures

**Exit Criteria:** User clicks "Start Audit" on a lead, sees desktop/mobile screenshots, Lighthouse scores, and specific findings (mobile overflow, missing form, etc.).

### Milestone 4: AI Analysis & Scoring ✦ Week 4
**Goal:** Every audited lead has an AI-generated report and fit score.

Deliverables:
- [ ] AI analysis service with structured prompts
- [ ] Industry-specific context injection
- [ ] Structured JSON output parsing
- [ ] Claim verification against stored evidence
- [ ] Lead fit score calculation (rule-based, 0-100)
- [ ] Score breakdown with reasons
- [ ] AI analysis display on lead detail page
- [ ] Verification badges (verified, unverified, contradicted)
- [ ] Batch analysis trigger
- [ ] Evidence linking in AI report

**Exit Criteria:** Lead detail page shows AI summary, strengths, evidence-backed opportunities, recommended service, and a score like "85/100" with clear reasons.

### Milestone 5: WhatsApp Integration ✦ Week 5
**Goal:** User can approve and send personalized WhatsApp messages.

Deliverables:
- [ ] WhatsApp Business API integration (Twilio or Gupshup)
- [ ] Template message management
- [ ] Personalized message draft generation
- [ ] Message preview and edit UI
- [ ] Approve and send flow
- [ ] Webhook endpoint for delivery events
- [ ] Message status tracking (sent, delivered, read)
- [ ] Incoming reply reception via webhook
- [ ] Conversation timeline on lead detail page
- [ ] WhatsApp chat-style UI component

**Exit Criteria:** User approves a message for a lead, it sends via WhatsApp, delivery status updates appear, and when the lead replies, it shows up in the conversation.

### Milestone 6: Follow-ups & Pipeline ✦ Week 6
**Goal:** System manages follow-ups and user manages pipeline.

Deliverables:
- [ ] APScheduler setup for follow-up checking
- [ ] Follow-up draft generation based on campaign rules
- [ ] Reply-based follow-up cancellation
- [ ] AI reply classification service
- [ ] Reply-triggered pipeline stage updates
- [ ] Task creation from replies
- [ ] Pipeline Kanban board UI with drag-and-drop
- [ ] Task list page with filters and actions
- [ ] Manual call notes and outcome recording
- [ ] Opt-out and suppression handling

**Exit Criteria:** After sending messages, system auto-creates follow-up drafts. When lead replies "interested", it auto-moves to Interested stage and creates a task. Kanban board shows all leads in their stages.

### Milestone 7: Analytics & Polish ✦ Week 7
**Goal:** Full analytics dashboard, polished UI, edge cases handled.

Deliverables:
- [ ] Analytics dashboard with discovery, audit, outreach, pipeline metrics
- [ ] Cost tracking per campaign
- [ ] Conversion funnel visualization
- [ ] Notification center in dashboard
- [ ] Error handling review (all edge cases)
- [ ] Loading states and empty states for all pages
- [ ] Responsive design verification
- [ ] Environment-based configuration
- [ ] README with setup instructions
- [ ] End-to-end testing with real businesses

**Exit Criteria:** Complete working product. User can run a full campaign from discovery to pipeline management. Analytics show meaningful data. No crashes on common edge cases.

## Stretch Goals (Post-MVP)

These are NOT part of the 7-week plan but can be added later:

- [ ] Email outreach channel (Resend integration)
- [ ] Integrated calling (Twilio Voice)
- [ ] Team collaboration (multiple users per workspace)
- [ ] Campaign templates (pre-built campaign configs)
- [ ] Lead export (CSV download)
- [ ] Webhook/Zapier integration for external tools
- [ ] White-label option
- [ ] Multi-language WhatsApp templates (Hindi, Marathi, etc.)
- [ ] Audit history (re-audit and compare)
- [ ] AI voice agent for automated calls
- [ ] Browser extension for manual lead capture
- [ ] Mobile app (React Native)

## Risk Register

| Risk | Impact | Mitigation |
|------|--------|-----------|
| WhatsApp template approval takes too long | Can't send messages | Prepare templates early in Week 3-4, submit for approval |
| Google Places API costs exceed budget | High API bills | Implement strict quotas, caching, and cost tracking |
| AI generates unsupported claims | Wrong information sent to leads | Claim verification engine, human approval before send |
| WhatsApp account gets restricted | Outreach stops | Follow all policies, respect rate limits, handle opt-outs |
| Playwright audits are slow | Long wait times for users | Parallel audits, timeout limits, progress indicators |
| Lighthouse crashes on some sites | Missing audit data | Graceful error handling, partial results OK |
| Reply classification is inaccurate | Wrong pipeline actions | Human review for uncertain classifications |

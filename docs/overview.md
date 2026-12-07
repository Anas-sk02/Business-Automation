# SignalForge AI — Project Overview

## What Is SignalForge AI?

SignalForge AI is an evidence-driven business intelligence, lead generation, and WhatsApp outreach automation platform. It helps businesses find potential customers, analyze their digital presence, and reach out with personalized, evidence-backed messages through WhatsApp.

## One-Line Summary

**Discover businesses → Audit their websites → AI-analyze opportunities → Send personalized WhatsApp messages → Track replies → Manage pipeline.**

## Core Problem

Businesses offering B2B services (website development, software development, digital marketing, AI automation) waste hours manually:
- Searching for potential customers across platforms
- Researching each business individually
- Writing personalized outreach messages
- Tracking conversations and follow-ups
- Managing their sales pipeline

SignalForge AI automates this entire workflow while maintaining evidence transparency, human approval controls, and ethical outreach practices.

## Who Uses It?

- Freelance web developers
- Software development agencies
- AI automation agencies
- Digital marketing agencies
- SaaS companies selling to businesses
- B2B sales teams
- Small businesses looking for customers

## Core Flow (7 Steps)

```
Step 1: DISCOVER    → Google Places API finds businesses (any industry, any city)
Step 2: AUDIT       → Playwright + Lighthouse audits each website
Step 3: ANALYZE     → AI generates evidence-based opportunity report
Step 4: SCORE       → Rule-based lead scoring (0-100)
Step 5: OUTREACH    → Personalized WhatsApp messages via Official API
Step 6: TRACK       → Reply detection, AI classification, conversation management
Step 7: MANAGE      → Pipeline stages from Discovered → Won/Lost
```

## Multi-Industry Support

Works for ANY business type:
- Coaching Institutes, Clinics, Restaurants, Gyms, Clothing Shops
- Electronics Stores, Banks, Real Estate, Salons, Hotels
- Manufacturers, Pharmacies, Schools, Car Dealers
- Custom industry (user types their own)

The system adapts search queries, audit checks, AI analysis, and WhatsApp messages based on the selected industry.

## Key Differentiators

1. **Evidence-based**: Every finding has source evidence, screenshots, verification status
2. **Website audit integration**: Real browser testing, not AI guesses
3. **Multi-industry adaptability**: Industry-specific checks and messaging
4. **Claim verification**: AI findings are verified against stored evidence
5. **WhatsApp-first**: Built for Indian market where WhatsApp is primary business channel
6. **Cost transparency**: Every campaign shows exact API and messaging costs

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Python, FastAPI, Pydantic |
| Database | PostgreSQL via Supabase |
| Auth | Supabase Auth |
| Storage | Supabase Storage (screenshots, reports) |
| Website Audit | Playwright, Google Lighthouse |
| AI | Gemini or Claude API |
| Business Discovery | Google Places API |
| WhatsApp | Official WhatsApp Business API (Twilio/Gupshup) |
| Background Tasks | FastAPI BackgroundTasks, APScheduler |
| Frontend Hosting | Vercel |
| Backend Hosting | Railway or Render |

## Project Status

- [x] Complete product specification
- [x] Architecture design
- [x] Database schema design
- [x] API endpoint design
- [ ] Stage 1: Foundation (Auth, DB, Dashboard shell)
- [ ] Stage 2: Discovery Engine
- [ ] Stage 3: Website Audit
- [ ] Stage 4: AI Analysis & Scoring
- [ ] Stage 5: WhatsApp Integration
- [ ] Stage 6: Follow-ups & Pipeline
- [ ] Stage 7: Analytics & Polish

## Documentation Index

| Document | Purpose |
|----------|---------|
| [overview.md](./overview.md) | This file — high-level project summary |
| [prd.md](./prd.md) | Product Requirements Document — features, user stories |
| [architecture.md](./architecture.md) | System architecture, data flows, component diagram |
| [database-schema.md](./database-schema.md) | Complete SQL schema with all tables |
| [api-reference.md](./api-reference.md) | Every API endpoint with request/response schemas |
| [implementation.md](./implementation.md) | Stage-by-stage build guide |
| [design.md](./design.md) | UI/UX design system, pages, components |
| [security.md](./security.md) | Security requirements, auth, data protection |
| [rules.md](./rules.md) | Coding conventions, naming, file structure |
| [goal.md](./goal.md) | Milestones, success metrics, timeline |
| [guide.md](./guide.md) | Developer setup, environment, dependencies |
| [prompts.md](./prompts.md) | All AI prompt templates |
| [whatsapp-integration.md](./whatsapp-integration.md) | WhatsApp Business API integration guide |
| [industry-templates.md](./industry-templates.md) | Industry-specific configurations |
| [testing.md](./testing.md) | Testing strategy and test cases |

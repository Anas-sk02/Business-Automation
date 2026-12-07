# SignalForge AI — Testing & Quality Assurance Guide

## Overview

SignalForge AI interacts with external APIs (Google Places, Playwright browser automation, Gemini/Claude LLMs, WhatsApp Cloud/Twilio API) and handles sensitive client communications. A rigorous testing strategy ensures high reliability without incurring unnecessary third-party API costs during development.

---

## 1. Testing Strategy & Layers

```
       ▲
      / \        E2E Tests (Pipeline runs from search to webhook update)
     /   \       Integration Tests (FastAPI + Supabase test DB)
    /     \      Contract Tests (Google Places, WhatsApp Webhook mocks)
   /_______\     Unit Tests (Scoring math, regex parsers, prompt validation)
```

| Layer | Tools | Purpose | Target Coverage |
|-------|-------|---------|-----------------|
| **Unit Tests** | `pytest`, `pytest-mock` | Validate scoring logic, deduplication, JSON validators | >90% |
| **Integration Tests** | `pytest-asyncio`, `httpx` | Test FastAPI endpoints with local/test Supabase instance | >80% |
| **Mock Engine** | `respx`, custom fixtures | Simulate external APIs (Google, WhatsApp, LLM) without cost | 100% of external calls |
| **Frontend Tests** | `vitest`, React Testing Library | Test Kanban drag-and-drop, message preview, filter components | >75% |
| **E2E Smoke Tests** | Playwright test runner | Verify the entire user journey end-to-end | Core happy paths |

---

## 2. Mocking External Dependencies

### 2.1 Google Places API Mock
Prevents burning Google Places API credits ($200 free credit) during test runs.

```python
# tests/mocks/mock_google_places.py
MOCK_PLACES_RESPONSE = {
    "places": [
        {
            "id": "ChIJN1t_tDeuEmsRUsoyG83frY4",
            "displayName": {"text": "Elite Coaching Academy"},
            "formattedAddress": "FC Road, Shivajinagar, Pune, Maharashtra 411005",
            "internationalPhoneNumber": "+91 98765 43210",
            "websiteUri": "http://elitecoachingpune.com",
            "rating": 4.7,
            "userRatingCount": 95,
            "businessStatus": "OPERATIONAL"
        }
    ]
}
```

### 2.2 Playwright Website Audit Mock
Simulates headless browser audit outputs (HTML, CSS overflow, SSL state) using local fixture files.

```python
# tests/mocks/mock_audit_runner.py
def mock_audit_success(url: str):
    return {
        "status": "completed",
        "url": url,
        "load_time_ms": 3200,
        "has_ssl": False,
        "mobile_viewport_ok": False,
        "horizontal_overflow_px": 64,
        "desktop_screenshot_path": "tests/fixtures/desktop_sample.png",
        "mobile_screenshot_path": "tests/fixtures/mobile_sample.png",
        "lighthouse_scores": {
            "performance": 45,
            "accessibility": 68,
            "seo": 72
        }
    }
```

### 2.3 LLM Structured Output Mock
Guarantees fast, deterministic JSON responses without spending LLM tokens.

```python
# tests/mocks/mock_ai_service.py
MOCK_ANALYSIS_RESPONSE = {
    "lead_score": 85,
    "confidence": "high",
    "key_pain_points": [
        {
            "issue": "Website fails mobile viewport test",
            "evidence_type": "mobile_overflow",
            "evidence_source": "Playwright 375px audit detected 64px horizontal scroll"
        }
    ],
    "suggested_outreach": {
        "template": "lead_audit_intro_v1",
        "parameters": {
            "business_name": "Elite Coaching Academy",
            "key_flaw": "mobile layout text cut-off on phones"
        }
    }
}
```

---

## 3. Core Test Suites

### 3.1 Lead Scoring Unit Tests (`tests/unit/test_scoring.py`)
Verifies that rule-based scoring executes deterministically:
- Missing website: Default score = 70
- Has website + broken mobile layout + slow (>4s): Score = 85-95
- High Google rating (>4.5) + good reviews (>50): +10 bonus points
- No phone number: Disqualified / score = 0

```python
def test_lead_score_calculation():
    audit_data = {
        "has_website": True,
        "mobile_viewport_ok": False,
        "load_time_ms": 4500,
        "has_ssl": False,
        "google_rating": 4.8,
        "review_count": 60
    }
    score = calculate_lead_score(audit_data)
    assert 80 <= score <= 95
```

---

### 3.2 WhatsApp Reply Classifier Tests (`tests/unit/test_classifier.py`)
Validates that incoming prospect messages are correctly classified:

```python
@pytest.mark.parametrize("incoming_text, expected_category, expected_stage", [
    ("Yes, please share details and price", "interested", "replied_positive"),
    ("HA bhejo kya cost hai", "interested", "replied_positive"),
    ("Not interested please don't message", "not_interested", "lost"),
    ("STOP", "opt_out", "opted_out"),
    ("Unsubscribe", "opt_out", "opted_out"),
    ("Who are you?", "clarification", "contacted"),
    ("Call me tomorrow at 4 PM", "interested", "in_negotiation"),
])
def test_reply_classification(incoming_text, expected_category, expected_stage):
    result = classify_whatsapp_reply(incoming_text)
    assert result["category"] == expected_category
    assert result["pipeline_stage"] == expected_stage
```

---

### 3.3 Opt-Out & Compliance Tests (`tests/unit/test_compliance.py`)
Ensures strict WhatsApp compliance:
- Any prospect who replies `STOP`, `Unsubscribe`, `Nahi chahiye`, `Band karo` MUST have `opt_out = True` set in the database immediately.
- The outbound message engine MUST refuse to send any message to an opted-out phone number.

```python
def test_opt_out_blocks_subsequent_sends(db_session):
    phone = "+919876543210"
    mark_opt_out(phone, reason="Prospect replied STOP")
    
    with pytest.raises(ComplianceViolationError):
        send_whatsapp_message(phone=phone, template="follow_up_v1")
```

---

## 4. End-to-End Pipeline Integration Test

### Test Flow (`tests/e2e/test_full_pipeline.py`)
Simulates the complete 7-step lifecycle:
1. Trigger discovery with mock search → Businesses saved in Supabase
2. Trigger audit task → Audit results and mock screenshots saved
3. Trigger AI analysis → Opportunity report and lead score generated
4. Approve outreach → Outbound WhatsApp template message queued
5. Simulate incoming webhook reply from prospect ("Yes send report")
6. Verify pipeline stage transitions to `replied_positive`
7. Verify audit trail and cost ledger entries recorded

---

## 5. Running Tests

### Setup Test Environment
```bash
# Navigate to backend
cd backend

# Create virtual environment & install test dependencies
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
pip install pytest pytest-asyncio pytest-mock respx httpx

# Set test environment variables
cp .env.example .env.test
```

### Running Test Suites
```bash
# Run all unit tests
pytest tests/unit -v

# Run with coverage report
pytest --cov=app tests/ --cov-report=term-missing

# Run integration tests (requires local Supabase / docker)
pytest tests/integration -v

# Run fast sanity check (excluding slow network tests)
pytest -m "not slow"
```

---

## 6. Pre-Commit Quality Checklist

Before committing or pushing code:
- [ ] All unit tests pass (`pytest tests/unit`)
- [ ] No hardcoded API keys or secrets in repository (`git diff`)
- [ ] Pydantic schema validation covers all request/response models
- [ ] Async error handlers catch external timeout errors (Playwright/Lighthouse timeouts)
- [ ] Opt-out logic verified and cannot be bypassed
- [ ] Database migrations tested up and down

# SignalForge AI — API Reference

## Base URL & Versioning

- **Development:** `http://localhost:8000/api/v1`
- **Production:** `https://api.signalforge.ai/api/v1`

All API endpoints follow RESTful conventions and return JSON responses.

---

## Authentication

All protected endpoints require a Supabase JWT Bearer token in the `Authorization` header:

```http
Authorization: Bearer <supabase_jwt_access_token>
```

Webhooks (e.g., Twilio/Meta WhatsApp webhook) authenticate via provider signature validation (`X-Twilio-Signature` or `X-Hub-Signature-256`).

---

## Standard Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Business with ID 'b123' does not exist",
    "details": []
  }
}
```

### Common HTTP Status Codes
| Status Code | Meaning |
|-------------|---------|
| `200 OK` | Request succeeded |
| `201 Created` | Resource created |
| `202 Accepted` | Async task initiated (Background Task running) |
| `400 Bad Request` | Invalid payload or validation error |
| `401 Unauthorized` | Missing or invalid Supabase JWT |
| `403 Forbidden` | Insufficient permissions |
| `404 Not Found` | Resource not found |
| `422 Unprocessable` | Pydantic validation failure |
| `429 Too Many Requests` | Rate limit exceeded |
| `500 Server Error` | Unhandled backend exception |

---

## 1. Discovery Endpoints

### 1.1 Trigger Business Search
Starts an asynchronous background search using Geoapify Places (Default, 100% Free) or Google Places API with dynamic keyword variations.

- **Endpoint:** `POST /discovery/search`
- **Permission:** Authenticated User

#### Request Body
```json
{
  "industry": "coaching_institutes",
  "city": "Pune",
  "area": "Kothrud",
  "custom_keywords": ["IIT JEE coaching", "NEET classes"],
  "radius_meters": 5000,
  "max_results": 40
}
```

#### Response (`202 Accepted`)
```json
{
  "success": true,
  "data": {
    "search_task_id": "tsk_8f9e12ab",
    "status": "in_progress",
    "estimated_duration_seconds": 15,
    "query": "coaching institutes near Kothrud, Pune"
  },
  "message": "Discovery task started in background"
}
```

---

### 1.2 List Discovered Businesses
Fetches discovered leads with filtering, sorting, and pagination.

- **Endpoint:** `GET /discovery/businesses`
- **Query Parameters:**
  - `industry` (optional, string)
  - `city` (optional, string)
  - `has_website` (optional, boolean)
  - `audit_status` (optional: `pending`, `completed`, `failed`)
  - `lead_score_min` (optional, integer 0-100)
  - `page` (default: 1)
  - `limit` (default: 20)

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "biz_01HQ8J7...",
        "name": "Apex IIT Academy",
        "industry": "coaching_institutes",
        "city": "Pune",
        "area": "Kothrud",
        "phone": "+919876543210",
        "website_url": "http://apexiitacademy.in",
        "has_website": true,
        "google_rating": 4.6,
        "review_count": 84,
        "audit_status": "completed",
        "lead_score": 88,
        "pipeline_stage": "analyzed",
        "created_at": "2026-10-27T08:30:00Z"
      }
    ],
    "pagination": {
      "total": 142,
      "page": 1,
      "limit": 20,
      "total_pages": 8
    }
  }
}
```

---

### 1.3 Get Single Business Detail
Retrieves comprehensive details for a business, including audit findings and AI analysis.

- **Endpoint:** `GET /discovery/businesses/{business_id}`
- **Response (`200 OK`)**
```json
{
  "success": true,
  "data": {
    "id": "biz_01HQ8J7...",
    "name": "Apex IIT Academy",
    "industry": "coaching_institutes",
    "address": "Shop 4, Karve Road, Kothrud, Pune 411038",
    "phone": "+919876543210",
    "website_url": "http://apexiitacademy.in",
    "google_rating": 4.6,
    "audit": {
      "id": "aud_01HQ8K9...",
      "desktop_screenshot": "https://storage.supabase.co/.../desktop.png",
      "mobile_screenshot": "https://storage.supabase.co/.../mobile.png",
      "performance_score": 42,
      "seo_score": 68,
      "mobile_viewport_ok": false,
      "has_ssl": false,
      "detected_issues": [
        "Horizontal scrolling on mobile viewport (375px)",
        "Missing SSL certificate (served over HTTP)",
        "LCP > 4.8 seconds",
        "No online demo booking or WhatsApp chat button"
      ]
    },
    "opportunity_report": {
      "summary": "High-reputation coaching center with severe mobile usability flaws and unencrypted website.",
      "estimated_lost_leads_monthly": "35-50 prospective students",
      "pitch_angle": "Mobile-first admissions portal + instant WhatsApp inquiry bot"
    }
  }
}
```

---

## 2. Website Audit Endpoints

### 2.1 Trigger Website Audit
Runs Playwright headless crawler and Google Lighthouse against the business website.

- **Endpoint:** `POST /audit/start`
- **Request Body:**
```json
{
  "business_id": "biz_01HQ8J7...",
  "viewport_checks": ["desktop_1920", "mobile_375"],
  "capture_screenshots": true,
  "run_lighthouse": true
}
```

#### Response (`202 Accepted`)
```json
{
  "success": true,
  "data": {
    "audit_id": "aud_01HQ8K9...",
    "business_id": "biz_01HQ8J7...",
    "status": "queued"
  },
  "message": "Website audit queued in background"
}
```

---

### 2.2 Get Audit Status & Report
- **Endpoint:** `GET /audit/{business_id}`
- **Response (`200 OK`)**
```json
{
  "success": true,
  "data": {
    "status": "completed",
    "started_at": "2026-10-27T08:35:10Z",
    "completed_at": "2026-10-27T08:35:28Z",
    "metrics": {
      "load_time_ms": 4820,
      "ssl_valid": false,
      "mobile_responsive": false,
      "viewport_overflow_px": 84,
      "lighthouse": {
        "performance": 42,
        "accessibility": 71,
        "best_practices": 55,
        "seo": 68
      }
    },
    "screenshots": {
      "desktop": "https://storage.supabase.co/buckets/audits/desktop_biz123.jpg",
      "mobile": "https://storage.supabase.co/buckets/audits/mobile_biz123.jpg"
    }
  }
}
```

---

## 3. AI Analysis & Scoring Endpoints

### 3.1 Run AI Opportunity Analysis
Analyzes audit findings + Google Places reviews using Claude/Gemini with strict claim verification.

- **Endpoint:** `POST /ai/analyze`
- **Request Body:**
```json
{
  "business_id": "biz_01HQ8J7...",
  "model_provider": "gemini-1.5-flash",
  "temperature": 0.2
}
```

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "business_id": "biz_01HQ8J7...",
    "lead_score": 88,
    "confidence_rating": "high",
    "key_pain_points": [
      {
        "issue": "Broken mobile layout on smartphones",
        "evidence_type": "mobile_viewport_overflow",
        "evidence_source": "Playwright 375px audit (84px right overflow)"
      },
      {
        "issue": "Security warning in Chrome/Firefox",
        "evidence_type": "missing_ssl",
        "evidence_source": "HTTP 301 missing SSL handshake"
      }
    ],
    "pitch_strategy": {
      "recommended_service": "Modern Mobile-Responsive Web Redesign + WhatsApp Inquiry Integration",
      "value_proposition": "Stop losing parents searching on mobile; convert 30% more student leads directly via WhatsApp.",
      "evidence_anchor": "Verified slow 4.8s mobile load time and broken horizontal scroll."
    }
  }
}
```

---

### 3.2 Generate Personalized WhatsApp Message
Generates personalized outreach draft matching pre-approved WhatsApp templates.

- **Endpoint:** `POST /ai/generate-pitch`
- **Request Body:**
```json
{
  "business_id": "biz_01HQ8J7...",
  "template_name": "lead_audit_intro_v1",
  "language": "en"
}
```

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "template_name": "lead_audit_intro_v1",
    "parameters": {
      "business_name": "Apex IIT Academy",
      "key_flaw": "mobile layout issue causing text to cut off on smartphones",
      "free_asset": "1-minute audit video screenshot",
      "sender_company": "WebCraft Solutions"
    },
    "preview_text": "Hi Apex IIT Academy team, I came across your academy on Karve Road while looking up top JEE institutes in Pune. While checking your website apexiitacademy.in on mobile, I noticed a layout issue causing text to cut off on smartphones. Would you like a quick 1-minute screenshot report showing how to fix this?"
  }
}
```

---

## 4. WhatsApp Outreach & Webhooks

### 4.1 Send WhatsApp Message
Sends an outreach message via WAHA (WhatsApp HTTP API, Default, ₹0 cost) or Twilio.

- **Endpoint:** `POST /api/leads/{id}/whatsapp/send`
- **Request Body:**
```json
{
  "message_body": "Hi Dr. Sharma, I noticed your clinic website...",
  "message_type": "text"
}
```

#### Response (`200 OK`)
```json
{
  "data": {
    "message_id": "true_919876543210@c.us_3EB0...",
    "status": "sent",
    "recipient_phone": "+919876543210",
    "cost_usd": 0.0,
    "provider": "waha",
    "sent_at": "2026-10-27T08:45:00Z"
  },
  "message": "Message dispatched successfully"
}
```

---

### 4.2 WhatsApp Inbound Webhook
Receives real-time delivery receipts (`sent`, `delivered`, `read`) and prospect replies.

- **Endpoint:** `POST /api/webhooks/whatsapp`
- **Authentication:** WAHA local container / Twilio `X-Twilio-Signature` header

---

### 4.3 WhatsApp Multi-Tenant Session Management

Manage individual user WhatsApp sessions for isolated QR pairing and device linking.

#### 4.3.1 Get Session Status
- **Endpoint:** `GET /api/whatsapp/session/status`
- **Response (`200 OK`):**
```json
{
  "data": {
    "session_name": "user_c0021c26432f426b96239b6a52498157",
    "status": "WORKING",
    "connected": true,
    "phone_number": "918087215103",
    "push_name": "Mohammad Anas"
  },
  "message": "WhatsApp session status retrieved"
}
```

#### 4.3.2 Start Session & Initialize Pairing
- **Endpoint:** `POST /api/whatsapp/session/start`
- **Response (`200 OK`):**
```json
{
  "data": {
    "session_name": "user_c0021c26432f426b96239b6a52498157",
    "status": "SCAN_QR_CODE",
    "connected": false,
    "phone_number": null,
    "push_name": null
  },
  "message": "WhatsApp session started"
}
```

#### 4.3.3 Get Pairing QR Code
- **Endpoint:** `GET /api/whatsapp/session/qr`
- **Response (`200 OK`):**
```json
{
  "data": {
    "session_name": "user_c0021c26432f426b96239b6a52498157",
    "qr_code": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "status": "SCAN_QR_CODE"
  },
  "message": "QR code retrieved successfully"
}
```

#### 4.3.4 Disconnect & Logout Session
- **Endpoint:** `POST /api/whatsapp/session/logout`
- **Response (`200 OK`):**
```json
{
  "data": {
    "success": true,
    "session_name": "user_c0021c26432f426b96239b6a52498157"
  },
  "message": "WhatsApp session disconnected successfully"
}
```

#### Sample Incoming Reply Payload
```json
{
  "object": "whatsapp_business_account",
  "entry": [{
    "changes": [{
      "value": {
        "messages": [{
          "from": "919876543210",
          "id": "wamid.HBgL...",
          "timestamp": "1730018720",
          "text": { "body": "Yes please, share the report and your charges." },
          "type": "text"
        }]
      }
    }]
  }]
}
```

#### Webhook Response (`200 OK`)
```json
{
  "status": "received",
  "action_taken": "classified_as_interested",
  "pipeline_updated_to": "replied_positive"
}
```

---

### 4.3 Meta Webhook Verification (GET)
Used during initial Meta App webhook setup handshake.

- **Endpoint:** `GET /whatsapp/webhook`
- **Query Parameters:**
  - `hub.mode`: `subscribe`
  - `hub.challenge`: `1158201444`
  - `hub.verify_token`: `<configured_verify_token>`
- **Response:** Plain text challenge string `1158201444`

---

## 5. Pipeline & CRM Endpoints

### 5.1 Get Pipeline Kanban Summary
- **Endpoint:** `GET /pipeline`
- **Response (`200 OK`)**
```json
{
  "success": true,
  "data": {
    "stages": {
      "discovered": 45,
      "audited": 38,
      "analyzed": 25,
      "contacted": 14,
      "replied_positive": 4,
      "in_negotiation": 2,
      "won": 1,
      "lost": 3,
      "unresponsive": 5
    },
    "total_leads": 137,
    "conversion_rate_percentage": 7.3
  }
}
```

---

### 5.2 Update Lead Pipeline Stage
- **Endpoint:** `PATCH /pipeline/{lead_id}/stage`
- **Request Body:**
```json
{
  "stage": "in_negotiation",
  "reason": "Client requested proposal for custom website redesign",
  "deal_value_inr": 35000
}
```
- **Response (`200 OK`)**
```json
{
  "success": true,
  "message": "Lead moved to in_negotiation stage"
}
```

---

## 6. Analytics & Cost Tracking

### 6.1 Get Cost & Usage Metrics
Tracks exact spending across Google Places API, AI Model tokens, and WhatsApp messaging.

- **Endpoint:** `GET /analytics/costs`
- **Query Parameters:**
  - `from_date`: `2026-10-01`
  - `to_date`: `2026-10-27`

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "google_places_cost_usd": 3.40,
    "ai_tokens_cost_usd": 1.15,
    "whatsapp_messages_cost_usd": 4.82,
    "total_spend_usd": 9.37,
    "total_businesses_processed": 142,
    "cost_per_acquired_lead_inr": 42.50
  }
}
```

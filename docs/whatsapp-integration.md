# SignalForge AI — WhatsApp Integration Guide

## Overview

SignalForge AI supports dual WhatsApp providers to offer 100% free local development as well as enterprise scalability:
1. **WAHA (WhatsApp HTTP API)**: **Default & Recommended** — Open-source Docker container (`devlikeapro/waha`) running on port 3001. Connects to your WhatsApp number by scanning a QR code. **₹0.00 cost**, zero template wait times, full flexibility.
2. **Twilio**: Official Meta WhatsApp Business API integration. Requires pre-approved templates and charges per marketing conversation.

---

## 1. Provider Comparison

| Feature | WAHA (WhatsApp HTTP API) | Twilio |
|---|---|---|
| **Cost** | **100% Free** (zero fees) | ~₹6-7 per marketing conversation |
| **Setup Complexity** | Very Simple (Docker 1-liner + QR scan) | Medium (Account, verification, templates) |
| **Meta Approval** | **Not Required** (Direct Web link) | Required (Business Verification, 24-72h) |
| **Templates** | Any custom personalized text | Pre-approved Meta templates only |
| **Testing Environment** | Real WhatsApp numbers instantly | Sandbox (requires join code) |
| **Infrastructure** | Local Docker container (`:3001`) | Cloud SaaS |
| **Webhook Support** | Yes (`message`, `message.ack`) | Yes (`X-Twilio-Signature`) |

**Recommendation:** Use **WAHA** for development and direct outreach. Use **Twilio** if enterprise official Meta green-badge compliance is required.

---

## 2. WAHA Setup (WhatsApp HTTP API)

### 2.1 Starting WAHA Container (Localhost-Only + Non-Default Credentials)

Bind WAHA strictly to loopback (`127.0.0.1:3001`) so the WAHA control API and dashboard are never exposed on public network interfaces (`0.0.0.0`), and set strong non-default credentials:

```powershell
docker run -d --name waha -p 127.0.0.1:3001:3000 -v waha_data:/app/.sessions `
  -e WHATSAPP_DEFAULT_ENGINE=NOWEB `
  -e WAHA_API_KEY=<strong-random-api-key> `
  -e WAHA_DASHBOARD_USERNAME=<custom-admin-user> `
  -e WAHA_DASHBOARD_PASSWORD=<strong-random-password> `
  -e WHATSAPP_SWAGGER_USERNAME=<custom-swagger-user> `
  -e WHATSAPP_SWAGGER_PASSWORD=<strong-random-password> `
  devlikeapro/waha
```

> **Security Note:** Never bind `-p 3001:3000` publicly without a firewall/reverse proxy, never commit real `WAHA_API_KEY` / passwords, and match `WAHA_API_KEY` in `backend/.env`.
> **Multi-User Isolation:** `devlikeapro/waha` (`>= 2026.6.1`) includes unlimited multi-session support for free (`WAHA_MULTI_SESSION=true`, default), giving every account its own isolated `user_{uuid}` QR session and reply routing. Set `WAHA_MULTI_SESSION=false` only if running a legacy WAHA Core (`< 2026.6.1`) container limited to `"default"`.

### 2.2 Pairing WhatsApp Account via QR Code

1. Open your browser and navigate to: **`http://localhost:3001/dashboard`**
2. On your smartphone, open **WhatsApp** → Tap **Settings** (or three dots) → **Linked Devices** → **Link a Device**.
3. Scan the QR code displayed on the WAHA dashboard.
4. Once scanned, the session status displays **`WORKING`**.

### 2.3 WAHA REST API Endpoints

* **Base URL**: `http://127.0.0.1:3001` (configurable via `WAHA_BASE_URL` in `backend/.env`)
* **Session Health**: `GET /api/sessions/default`
* **Send Text Message**:
  ```http
  POST /api/sendText
  Content-Type: application/json

  {
    "session": "default",
    "chatId": "918087215103@c.us",
    "text": "Hi Rahul, I noticed your clinic website..."
  }
  ```
* **Chat ID Format**: `<country_code><phone_number>@c.us` (e.g. `+91 98220 12345` -> `919822012345@c.us`).

### 2.4 Multi-Tenant / Per-User WAHA Session Architecture

To prevent all users from sending messages through a single admin WhatsApp number, SignalForge AI implements an isolated per-user WAHA multi-session model:

1. **Deterministic Session Naming**: Every user receives a unique session key: `user_{clean_uuid}` (e.g. `user_c0021c26432f426b96239b6a52498157`).
2. **In-App QR Pairing**:
   - In **Settings ➔ WhatsApp Connection**, the user clicks **Connect My WhatsApp**.
   - The web app requests `POST /api/whatsapp/session/start` and displays the live pairing QR code from `GET /api/whatsapp/session/qr`.
   - The user scans the QR using their personal or business WhatsApp app.
3. **Isolated Dispatch**:
   - When user dispatches approved outreach, `WhatsAppService._send_waha` routes payload with `"session": "user_{clean_uuid}"`.
   - Outgoing messages strictly display the paired user's phone number.
4. **Session Lifecycle Endpoints**:
   - `GET /api/whatsapp/session/status`: Real-time connection status, paired phone, and push name.
   - `POST /api/whatsapp/session/start`: Initialize/start session for QR scanning.
   - `GET /api/whatsapp/session/qr`: Fetch base64 data URL for QR pairing.
   - `POST /api/whatsapp/session/logout`: Disconnect and stop user session.
5. **Fallback Compatibility**: If no user-specific session is paired, the platform gracefully checks if the administrative `"default"` session is active before raising an unlinked account prompt.

---

## 3. Twilio Setup (Enterprise Alternative)

### 2.1 Account Setup
1. Create account at https://www.twilio.com
2. Verify your phone number
3. Go to **Messaging → Try it Out → Send a WhatsApp message**
4. Follow sandbox setup instructions:
   - Send "join <sandbox-word>" from your WhatsApp to Twilio's sandbox number
   - This registers your number for testing

### 2.2 Sandbox vs Production

| | Sandbox (Testing) | Production |
|---|---|---|
| Cost | Free | Per conversation |
| Recipients | Only pre-registered numbers | Any number |
| Templates | Pre-built sandbox templates | Your custom templates (Meta-approved) |
| From number | Twilio sandbox number | Your registered WhatsApp Business number |
| Webhook support | Yes | Yes |

### 2.3 Production Setup
1. Apply for a WhatsApp Business Profile through Twilio
2. Register a phone number for WhatsApp Business
3. Complete Meta Business Verification
4. Submit message templates for approval
5. Configure webhook URL

### 2.4 Credentials
```
Account SID: ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx  → WHATSAPP_ACCOUNT_SID
Auth Token: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx     → WHATSAPP_AUTH_TOKEN
WhatsApp Number: +14155238886 (sandbox)          → WHATSAPP_FROM_NUMBER
```

---

## 3. Template Messages

### 3.1 Why Templates?
WhatsApp Business API requires pre-approved templates to START a conversation with a user. You cannot send free-form messages unless the user has messaged you first within the last 24 hours.

### 3.2 Template Categories
| Category | When to Use | Cost |
|----------|------------|------|
| Marketing | Cold outreach, promotions | Highest (~₹6-7/conversation) |
| Utility | Order updates, reminders | Medium (~₹2-3/conversation) |
| Authentication | OTP, login codes | Lowest |

**SignalForge uses Marketing templates** for initial outreach and follow-ups.

### 3.3 Template Examples

**Template 1: Initial Outreach**
```
Name: business_website_intro
Category: Marketing
Language: English

Body:
Hi {{1}},

I recently reviewed {{2}}'s online presence and noticed a few areas where your website could better serve your customers.

For example, {{3}}.

Would you be open to a quick 5-minute conversation about how we could help improve this?

Best regards,
{{4}} from {{5}}
```

**Template 2: First Follow-up**
```
Name: website_followup_1
Category: Marketing
Language: English

Body:
Hi {{1}},

I reached out a few days ago about {{2}}'s website. I understand you might be busy — just wanted to check if you had a moment to discuss the suggestions I mentioned.

Happy to share more details whenever convenient for you.

{{3}} from {{4}}
```

**Template 3: Final Follow-up**
```
Name: website_followup_final
Category: Marketing
Language: English

Body:
Hi {{1}},

This is my last follow-up about the website improvements for {{2}}. I won't take more of your time, but if you ever need help with your online presence, feel free to reach out.

Wishing you success!
{{3}} from {{4}}
```

**Template 4: No Website Found**
```
Name: no_website_outreach
Category: Marketing
Language: English

Body:
Hi {{1}},

I was looking at businesses in {{2}} and noticed that {{3}} might not have a website yet. In today's digital world, a professional website can help your customers find you more easily.

Would you be interested in exploring how a simple website could benefit your business?

{{4}} from {{5}}
```

### 3.4 Template Submission (Twilio)
```python
# Submit template via Twilio Console or API
# Go to: Messaging → Content Template Builder
# Or use the API:
from twilio.rest import Client

client = Client(account_sid, auth_token)

content = client.content.v1.contents.create(
    friendly_name="business_website_intro",
    language="en",
    variables={"1": "there", "2": "Business Name", "3": "issue", "4": "Name", "5": "Company"},
    types={
        "twilio/text": {
            "body": "Hi {{1}}, I recently reviewed {{2}}'s online presence..."
        }
    }
)
```

### 3.5 Template Approval Timeline
- Submit template
- Meta reviews (24-72 hours)
- Status: Approved, Rejected, or Pending
- If rejected: review reason, modify, resubmit
- Common rejection reasons: misleading content, missing opt-out, promotional language

---

## 4. Sending Messages

### 4.1 Send Template Message (Twilio)

```python
from twilio.rest import Client

class WhatsAppService:
    def __init__(self, account_sid, auth_token, from_number):
        self.client = Client(account_sid, auth_token)
        self.from_number = from_number
    
    async def send_template_message(
        self,
        to_number: str,
        template_sid: str,
        variables: dict
    ) -> dict:
        """Send a template message via WhatsApp."""
        try:
            message = self.client.messages.create(
                from_=f"whatsapp:{self.from_number}",
                to=f"whatsapp:{to_number}",
                content_sid=template_sid,
                content_variables=json.dumps(variables)
            )
            
            return {
                "success": True,
                "message_sid": message.sid,
                "status": message.status
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    async def send_freeform_message(
        self,
        to_number: str,
        body: str
    ) -> dict:
        """Send a free-form message (only within 24h reply window)."""
        try:
            message = self.client.messages.create(
                from_=f"whatsapp:{self.from_number}",
                to=f"whatsapp:{to_number}",
                body=body
            )
            return {
                "success": True,
                "message_sid": message.sid
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
```

### 4.2 Message Flow
```
1. Generate personalized message (AI)
2. Map message content to template variables
3. Save to whatsapp_messages table (status: "draft")
4. User reviews and approves
5. Update status to "approved"
6. Send via Twilio API
7. Update status to "sent" with wa_message_id
8. Webhook updates: "delivered", "read"
```

---

## 5. Webhook Configuration

### 5.1 Webhook URL
```
Production: https://your-api.com/api/webhooks/whatsapp
Development: Use ngrok or similar tunnel
```

### 5.2 Twilio Webhook Setup
1. Go to Twilio Console → Messaging → Settings → WhatsApp Sandbox Settings
2. Set "When a message comes in" URL to your webhook
3. Set "Status callback URL" to the same webhook
4. Method: POST

### 5.3 Webhook Handler

```python
from fastapi import APIRouter, Request, HTTPException
from twilio.request_validator import RequestValidator

router = APIRouter()

@router.post("/api/webhooks/whatsapp")
async def whatsapp_webhook(request: Request):
    """Handle incoming WhatsApp webhooks from Twilio."""
    
    # 1. Validate signature
    validator = RequestValidator(settings.WHATSAPP_AUTH_TOKEN)
    form_data = await request.form()
    
    url = str(request.url)
    signature = request.headers.get("X-Twilio-Signature", "")
    
    if not validator.validate(url, dict(form_data), signature):
        raise HTTPException(status_code=403, detail="Invalid webhook signature")
    
    # 2. Determine event type
    message_sid = form_data.get("MessageSid")
    message_status = form_data.get("MessageStatus")  # sent, delivered, read, failed
    from_number = form_data.get("From", "").replace("whatsapp:", "")
    to_number = form_data.get("To", "").replace("whatsapp:", "")
    body = form_data.get("Body", "")
    
    # 3. Handle status update (outbound message status change)
    if message_status and message_sid:
        await handle_status_update(message_sid, message_status)
        return {"status": "ok"}
    
    # 4. Handle incoming message (reply from lead)
    if body and from_number:
        await handle_incoming_message(from_number, body, message_sid)
        return {"status": "ok"}
    
    return {"status": "ignored"}


async def handle_status_update(message_sid: str, status: str):
    """Update message delivery status."""
    # Find message by wa_message_id
    # Update status (sent → delivered → read)
    # Update timestamp (delivered_at, read_at)
    # Deduplicate: check if already processed
    pass


async def handle_incoming_message(from_number: str, body: str, message_sid: str):
    """Process incoming reply from a lead."""
    # 1. Find lead by phone number
    # 2. Check if message_sid already processed (idempotency)
    # 3. Save inbound message to whatsapp_messages
    # 4. Classify reply using AI
    # 5. Update lead pipeline_stage based on classification
    # 6. Cancel pending follow-ups
    # 7. Create appropriate task
    # 8. Send notification to user
    pass
```

---

## 6. Conversation Windows

### 6.1 How WhatsApp Conversations Work
```
Business-initiated conversation:
- You send first message using a TEMPLATE
- Opens a 24-hour "marketing" conversation window
- You pay for this conversation
- Within the 24 hours, you can send more template messages

User-initiated conversation:
- Customer messages you first
- Opens a 24-hour "service" conversation window
- This window is FREE
- Within these 24 hours, you can send FREE-FORM messages (no template needed)
```

### 6.2 Important for SignalForge
```
Initial outreach → Template message (paid)
Lead replies → 24h service window opens (free)
Within 24h of reply → Send free-form messages (AI-generated replies)
After 24h without reply → Need another template message (paid)
Follow-ups after gap → Template message (paid)
```

---

## 7. Opt-out Handling

### 7.1 Detection
Check incoming messages for opt-out keywords:
```python
OPT_OUT_KEYWORDS = [
    "stop", "unsubscribe", "remove", "cancel",
    "don't message", "don't contact",
    "band karo", "mat bhejo", "rukho",
    "no more messages", "opt out"
]

def is_opt_out(message_text: str) -> bool:
    text_lower = message_text.lower().strip()
    return any(keyword in text_lower for keyword in OPT_OUT_KEYWORDS)
```

### 7.2 Action on Opt-out
1. Immediately update lead: `is_suppressed = True`, `pipeline_stage = "opted_out"`
2. Cancel ALL pending follow-ups for this lead
3. Add to suppression list (check before any future sends)
4. Send acknowledgment: "You've been removed from our contact list. We won't message you again."
5. Never message this number again, even in future campaigns

---

## 8. Rate Limiting & Best Practices

### 8.1 Sending Limits
- **Start slow**: 50 messages/day for new numbers
- **Ramp up gradually**: Increase over weeks as reputation builds
- **Quality rating**: Meta monitors quality; poor rating = reduced limits
- **Too many blocks/reports**: Account can be restricted

### 8.2 Best Practices
1. **Space out messages**: Don't send 50 messages in 1 minute
2. **Respect quiet hours**: No messages 9pm-9am
3. **Personalize**: Generic blast = more blocks = lower quality rating
4. **Evidence-based**: Reference real findings, not generic pitches
5. **Easy opt-out**: Make it clear how to stop receiving messages
6. **Monitor blocks**: If block rate increases, pause and review messaging

### 8.3 Implementation
```python
# Add delay between sends
import asyncio

async def send_batch(leads, campaign):
    for i, lead in enumerate(leads):
        await send_whatsapp(lead)
        
        # Wait 5-10 seconds between messages
        await asyncio.sleep(random.uniform(5, 10))
        
        # Pause for 2 minutes every 10 messages
        if (i + 1) % 10 == 0:
            await asyncio.sleep(120)
```

---

## 9. Cost Tracking

```python
# Track cost per message/conversation
async def track_whatsapp_cost(campaign_id: str, conversation_type: str):
    # Approximate costs (India, 2026)
    costs = {
        "marketing": 0.07,      # USD (~₹6-7)
        "utility": 0.025,       # USD (~₹2-3)
        "service": 0.0,         # Free (user-initiated)
    }
    
    cost_usd = costs.get(conversation_type, 0.07)
    cost_inr = cost_usd * 85  # Approximate USD to INR
    
    await save_api_cost(
        campaign_id=campaign_id,
        service="whatsapp",
        operation=f"send_{conversation_type}",
        cost_usd=cost_usd,
        cost_inr=cost_inr
    )
```

---

## 10. Testing Checklist

```
Setup:
  ✅ Twilio account created
  ✅ WhatsApp sandbox configured
  ✅ Your number joined sandbox
  ✅ Webhook URL configured (use ngrok for local dev)

Sending:
  ✅ Send sandbox template message to your number
  ✅ Message arrives on WhatsApp
  ✅ Status webhook fires (sent, delivered, read)

Receiving:
  ✅ Reply to the message on WhatsApp
  ✅ Webhook fires with incoming message
  ✅ Reply saved to database
  ✅ Reply classified correctly

Edge Cases:
  ✅ Send to invalid number → handle error
  ✅ Send to unregistered WhatsApp number → handle error
  ✅ Duplicate webhook → handled idempotently
  ✅ Opt-out message → lead suppressed
  ✅ Webhook signature validation works
```

"""FastAPI Router for WhatsApp Outreach, Draft Management, and Webhooks.

Implements endpoints conforming to:
- docs/decisions.md Sections 3, 4, 10, 11
- docs/implementation.md Stage 5 (Task 4)
- docs/api-reference.md Section 4
- docs/security.md
"""

import asyncio
import base64
import hashlib
import hmac
import json
import logging
from typing import Any, Dict, List, Optional
from urllib.parse import parse_qsl
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import PlainTextResponse

from backend.config import settings
from backend.database import get_supabase_client
from backend.dependencies import get_current_user, get_owned_lead
from backend.services.events import publish_user_event
from backend.models.common import ResponseEnvelope
from backend.models.whatsapp import (
    GenerateDraftRequest,
    InboxConversationItem,
    SendDirectReplyRequest,
    SendMessageRequest,
    SendMessageResponse,
    UpdateDraftRequest,
    WhatsAppDraftResponse,
    WhatsAppInboxResponse,
    WhatsAppMessageResponse,
    WhatsAppSessionQRResponse,
    WhatsAppSessionStatus,
)
from backend.services.message_generator import (
    CampaignBudgetExceededError as DraftBudgetError,
    LeadNotFoundError,
    LeadSuppressedError as DraftSuppressedError,
    MessageGenerationError,
    MessageGeneratorService,
)
from backend.services.webhook_processor import WebhookProcessorService
from backend.services.whatsapp import (
    CampaignBudgetExceededError as DeliveryBudgetError,
    DailyLimitExceededError,
    LeadSuppressedError as DeliverySuppressedError,
    MessageAlreadySentError,
    MessageNotApprovedError,
    MessageNotFoundError,
    QuietHoursError,
    WhatsAppDeliveryError,
    WhatsAppService,
)

logger = logging.getLogger("signalforge.whatsapp_router")

router = APIRouter()


# ============================================================================
# Authenticated Outreach & Draft Endpoints
# ============================================================================

@router.post(
    "/leads/{id}/whatsapp/draft",
    response_model=ResponseEnvelope[WhatsAppDraftResponse],
    summary="Generate personalized WhatsApp outreach draft",
)
async def generate_outreach_draft(
    id: str,
    body: Optional[GenerateDraftRequest] = None,
    lead: Dict[str, Any] = Depends(get_owned_lead),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[WhatsAppDraftResponse]:
    """Generate a high-converting, evidence-grounded WhatsApp message draft for an owned lead."""
    service = MessageGeneratorService()
    instructions = body.instructions if body else None
    template_name = body.template_name if body else None

    try:
        draft = await service.generate_draft(
            lead_id=lead["id"],
            user_id=user["id"],
            instructions=instructions,
            template_name=template_name,
        )
        return ResponseEnvelope(
            data=draft,
            message="Outreach draft generated successfully",
        )
    except LeadNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except (DraftSuppressedError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except DraftBudgetError as exc:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(exc))
    except MessageGenerationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.get(
    "/leads/{id}/whatsapp/draft",
    response_model=ResponseEnvelope[Optional[WhatsAppDraftResponse]],
    summary="Retrieve current active draft message",
)
async def get_outreach_draft(
    id: str,
    lead: Dict[str, Any] = Depends(get_owned_lead),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[Optional[WhatsAppDraftResponse]]:
    """Fetch the active attempt-0 outreach message draft for an owned lead."""
    service = MessageGeneratorService()
    try:
        draft = await service.get_draft(lead_id=lead["id"], user_id=user["id"])
        if not draft:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No active draft found for lead '{lead['id']}'",
            )
        return ResponseEnvelope(
            data=draft,
            message="Draft retrieved successfully",
        )
    except HTTPException:
        raise
    except LeadNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))


@router.put(
    "/leads/{id}/whatsapp/draft",
    response_model=ResponseEnvelope[WhatsAppDraftResponse],
    summary="Update draft message text or approval status",
)
async def update_outreach_draft(
    id: str,
    body: UpdateDraftRequest,
    lead: Dict[str, Any] = Depends(get_owned_lead),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[WhatsAppDraftResponse]:
    """Manually edit draft text or advance status to 'pending_approval' or 'approved'."""
    service = MessageGeneratorService()
    try:
        updated = await service.update_draft(
            lead_id=lead["id"],
            user_id=user["id"],
            request=body,
        )
        return ResponseEnvelope(
            data=updated,
            message="Draft updated successfully",
        )
    except LeadNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post(
    "/leads/{id}/whatsapp/send",
    response_model=ResponseEnvelope[SendMessageResponse],
    summary="Send approved WhatsApp message",
)
async def send_whatsapp_message(
    id: str,
    body: Optional[SendMessageRequest] = None,
    lead: Dict[str, Any] = Depends(get_owned_lead),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[SendMessageResponse]:
    """Dispatch an approved WhatsApp message with full guardrails and anti-double-send safety."""
    db = get_supabase_client()
    whatsapp_service = WhatsAppService(db_client=db)

    # 1. Resolve target message UUID
    target_msg_id: Optional[str] = body.message_id if body else None
    ignore_quiet_hours: bool = body.ignore_quiet_hours if body else False

    if target_msg_id:
        # Cross-lead / multi-tenant ownership check: verify message belongs to this lead & campaign
        chk_res = (
            db.table("whatsapp_messages")
            .select("id, status")
            .eq("id", target_msg_id)
            .eq("lead_id", lead["id"])
            .eq("campaign_id", lead["campaign_id"])
            .execute()
        )
        if not chk_res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Message '{target_msg_id}' not found for lead '{lead['id']}'",
            )
    else:
        # Look for the active approved draft for this lead
        active_res = (
            db.table("whatsapp_messages")
            .select("id, status")
            .eq("lead_id", lead["id"])
            .eq("campaign_id", lead["campaign_id"])
            .eq("direction", "outbound")
            .eq("followup_attempt", 0)
            .execute()
        )
        active_rows = active_res.data or []
        approved_rows = [r for r in active_rows if r.get("status") == "approved"]

        if approved_rows:
            target_msg_id = approved_rows[0]["id"]
        elif any(r.get("status") in ("draft", "pending_approval") for r in active_rows):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot send message: Draft has not been approved yet. Explicit approval is required before sending.",
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No approved message found for lead '{lead['id']}' to send",
            )

    # 2. Dispatch via WhatsApp service
    try:
        sent_response = await whatsapp_service.send_message(
            message_id=target_msg_id,
            user_id=user["id"],
            ignore_quiet_hours=ignore_quiet_hours,
        )
        return ResponseEnvelope(
            data=sent_response,
            message="Message sent successfully",
        )
    except MessageNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except (MessageNotApprovedError, DeliverySuppressedError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except MessageAlreadySentError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    except QuietHoursError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except DailyLimitExceededError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    except DeliveryBudgetError as exc:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(exc))
    except WhatsAppDeliveryError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.post(
    "/leads/{id}/whatsapp/reply",
    response_model=ResponseEnvelope[SendMessageResponse],
    summary="Send a direct human-authored reply in an existing conversation",
)
async def send_whatsapp_direct_reply(
    id: str,
    body: SendDirectReplyRequest,
    lead: Dict[str, Any] = Depends(get_owned_lead),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[SendMessageResponse]:
    """Send a manual reply directly from WhatsAppChat or /inbox."""
    db = get_supabase_client()
    whatsapp_service = WhatsAppService(db_client=db)
    try:
        sent_response = await whatsapp_service.send_direct_reply(
            lead_id=lead["id"],
            user_id=user["id"],
            message_body=body.message_body,
        )
        return ResponseEnvelope(
            data=sent_response,
            message="Reply sent successfully",
        )
    except MessageNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except (DeliverySuppressedError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except DailyLimitExceededError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    except WhatsAppDeliveryError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.get(
    "/leads/{id}/whatsapp/messages",
    response_model=ResponseEnvelope[List[WhatsAppMessageResponse]],
    summary="Retrieve lead WhatsApp conversation history",
)
async def get_lead_whatsapp_messages(
    id: str,
    lead: Dict[str, Any] = Depends(get_owned_lead),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[List[WhatsAppMessageResponse]]:
    """Retrieve chronological conversation history for the lead's WhatsApp timeline."""
    db = get_supabase_client()
    try:
        res = (
            db.table("whatsapp_messages")
            .select("*")
            .eq("lead_id", lead["id"])
            .eq("campaign_id", lead["campaign_id"])
            .order("created_at", desc=False)
            .execute()
        )
        raw_records = res.data or []
        validated_messages = [WhatsAppMessageResponse.model_validate(r) for r in raw_records]

        return ResponseEnvelope(
            data=validated_messages,
            message="Conversation history retrieved successfully",
        )
    except Exception as exc:
        logger.error(f"Failed to retrieve conversation history for lead {lead['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve WhatsApp conversation history",
        ) from exc


# ============================================================================
# Unified WhatsApp Inbox Endpoint
# ============================================================================

@router.get(
    "/whatsapp/inbox",
    response_model=ResponseEnvelope[WhatsAppInboxResponse],
    summary="List unified WhatsApp conversations across campaigns",
    tags=["WhatsApp"],
)
async def get_whatsapp_inbox(
    filter: str = Query(default="all", description="Filter: all, needs_reply, interested, drafts"),
    search: Optional[str] = Query(default=None, description="Search by business name, phone, or message"),
    campaign_id: Optional[str] = Query(default=None, description="Optional campaign scope"),
    limit: int = Query(default=50, ge=1, le=200),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[WhatsAppInboxResponse]:
    """Return user's WhatsApp conversations grouped by lead and sorted by latest activity."""
    db = get_supabase_client()
    user_id = user["id"]

    try:
        camp_query = db.table("campaigns").select("id, name").eq("user_id", user_id)
        if campaign_id:
            camp_query = camp_query.eq("id", campaign_id)
        camp_res = camp_query.execute()
        campaigns = {c["id"]: c.get("name") or "Campaign" for c in (camp_res.data or []) if c.get("id")}

        if not campaigns:
            return ResponseEnvelope(
                data=WhatsAppInboxResponse(
                    conversations=[],
                    counts={"all": 0, "needs_reply": 0, "interested": 0, "drafts": 0},
                ),
                message="Inbox retrieved successfully",
            )

        campaign_ids = list(campaigns.keys())
        leads_res = (
            db.table("leads")
            .select(
                "id, campaign_id, business_name, phone, whatsapp_status, "
                "pipeline_stage, fit_score, is_suppressed, suppression_reason"
            )
            .in_("campaign_id", campaign_ids)
            .execute()
        )
        leads_by_id = {r["id"]: r for r in (leads_res.data or []) if r.get("id")}

        msg_res = (
            db.table("whatsapp_messages")
            .select("*")
            .in_("campaign_id", campaign_ids)
            .order("created_at", desc=True)
            .limit(1000)
            .execute()
        )
        all_msgs = [m for m in (msg_res.data or []) if m.get("status") != "cancelled"]

        grouped: Dict[str, Dict[str, Any]] = {}
        for m in all_msgs:
            lid = m.get("lead_id")
            if not lid or lid not in leads_by_id:
                continue
            bucket = grouped.get(lid)
            if bucket is None:
                bucket = {
                    "latest": m,
                    "count": 1,
                    "has_active_draft": m.get("status") in ("draft", "pending_approval", "approved"),
                    "classification": m.get("reply_classification"),
                }
                grouped[lid] = bucket
            else:
                bucket["count"] += 1
                if m.get("status") in ("draft", "pending_approval", "approved"):
                    bucket["has_active_draft"] = True
                if not bucket["classification"] and m.get("reply_classification"):
                    bucket["classification"] = m.get("reply_classification")

        all_items: List[InboxConversationItem] = []
        for lid, info in grouped.items():
            lead = leads_by_id[lid]
            latest = info["latest"]
            stage = str(lead.get("pipeline_stage") or "discovered").lower()
            cid = str(lead.get("campaign_id") or latest.get("campaign_id") or "")
            direction = str(latest.get("direction") or "outbound")
            needs_reply = (direction == "inbound") or (stage in ("replied", "interested", "followup_due"))

            all_items.append(
                InboxConversationItem(
                    lead_id=lid,
                    campaign_id=cid,
                    campaign_name=campaigns.get(cid, "Campaign"),
                    business_name=lead.get("business_name") or "Unknown Business",
                    phone=lead.get("phone") or latest.get("to_number") or latest.get("from_number"),
                    whatsapp_status=lead.get("whatsapp_status") or "unknown",
                    pipeline_stage=stage,
                    fit_score=lead.get("fit_score"),
                    is_suppressed=bool(lead.get("is_suppressed")),
                    suppression_reason=lead.get("suppression_reason"),
                    last_message_id=str(latest.get("id") or ""),
                    last_message_body=str(latest.get("message_body") or ""),
                    last_message_direction=latest.get("direction") or "outbound",
                    last_message_status=latest.get("status") or "sent",
                    last_message_at=latest.get("created_at") or latest.get("sent_at"),
                    reply_classification=info["classification"],
                    needs_reply=needs_reply,
                    has_active_draft=bool(info["has_active_draft"]),
                    total_messages=int(info["count"]),
                )
            )

        counts = {
            "all": len(all_items),
            "needs_reply": sum(1 for it in all_items if it.needs_reply and not it.is_suppressed),
            "interested": sum(1 for it in all_items if it.pipeline_stage in ("interested", "meeting_scheduled", "proposal_sent")),
            "drafts": sum(1 for it in all_items if it.has_active_draft),
        }

        filtered = all_items
        f_norm = (filter or "all").strip().lower()
        if f_norm == "needs_reply":
            filtered = [it for it in filtered if it.needs_reply and not it.is_suppressed]
        elif f_norm == "interested":
            filtered = [
                it for it in filtered
                if it.pipeline_stage in ("interested", "meeting_scheduled", "proposal_sent")
            ]
        elif f_norm == "drafts":
            filtered = [it for it in filtered if it.has_active_draft]

        if search and search.strip():
            q = search.strip().lower()
            filtered = [
                it for it in filtered
                if q in it.business_name.lower()
                or q in (it.phone or "").lower()
                or q in it.campaign_name.lower()
                or q in it.last_message_body.lower()
            ]

        return ResponseEnvelope(
            data=WhatsAppInboxResponse(
                conversations=filtered[:limit],
                counts=counts,
            ),
            message="Inbox retrieved successfully",
        )
    except Exception as exc:
        logger.error(f"Error fetching WhatsApp inbox for user {user_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve WhatsApp inbox",
        ) from exc


# ============================================================================
# Multi-Tenant WhatsApp Session Management Endpoints
# ============================================================================

@router.get(
    "/whatsapp/session/status",
    response_model=ResponseEnvelope[WhatsAppSessionStatus],
    summary="Get user's isolated WhatsApp session status",
    tags=["WhatsApp"],
)
async def get_whatsapp_session_status(
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Retrieve the real-time WAHA session connection status for the authenticated user."""
    db = get_supabase_client()
    svc = WhatsAppService(db_client=db)
    user_id = user["id"]

    status_result, quota_result = await asyncio.gather(
        svc.get_session_status(user_id),
        svc.get_daily_send_count(user_id),
        return_exceptions=True,
    )
    if isinstance(quota_result, Exception):
        logger.debug(f"Daily send count notice for user {user_id}: {quota_result}")
        daily_sent_count = 0
    else:
        daily_sent_count = int(quota_result or 0)

    try:
        if isinstance(status_result, Exception):
            raise status_result
        status_info = status_result

        # Sync detected phone number to user's profile if connected
        if status_info.get("connected") and status_info.get("phone_number"):
            phone = status_info["phone_number"]
            formatted_phone = f"+{phone}" if not phone.startswith("+") else phone
            try:
                db.table("profiles").update({"whatsapp_number": formatted_phone}).eq("id", user_id).execute()
            except Exception as e:
                logger.debug(f"Profile whatsapp sync notice: {e}")

        return {
            "data": WhatsAppSessionStatus(
                **status_info,
                daily_sent_count=daily_sent_count,
                daily_send_limit=settings.DAILY_SEND_LIMIT,
                provider=svc.provider,
            ),
            "message": "WhatsApp session status retrieved",
        }
    except Exception as exc:
        logger.error(f"Error fetching WhatsApp session status for user {user_id}: {exc}", exc_info=True)
        try:
            fallback_name = svc.resolve_session_name(user_id)
        except Exception:
            fallback_name = "default"
        return {
            "data": WhatsAppSessionStatus(
                session_name=fallback_name,
                status="SERVICE_UNAVAILABLE",
                connected=False,
                single_session_mode=(fallback_name == "default"),
                daily_sent_count=daily_sent_count,
                daily_send_limit=settings.DAILY_SEND_LIMIT,
                provider=svc.provider,
            ),
            "message": "WhatsApp service is currently offline or unreachable",
        }


@router.post(
    "/whatsapp/session/start",
    response_model=ResponseEnvelope[WhatsAppSessionStatus],
    summary="Initialize or start user's isolated WhatsApp session",
    tags=["WhatsApp"],
)
async def start_whatsapp_session(
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Start or create an isolated WAHA session for the current user to prepare for QR scanning."""
    db = get_supabase_client()
    svc = WhatsAppService(db_client=db)
    user_id = user["id"]

    try:
        res = await svc.start_session(user_id)
        publish_user_event(user_id, "whatsapp.session", res)
        return {
            "data": WhatsAppSessionStatus(**res),
            "message": "WhatsApp session started",
        }
    except WhatsAppDeliveryError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        logger.error(f"Error starting WhatsApp session for user {user_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to start WhatsApp session: {exc}",
        ) from exc


@router.get(
    "/whatsapp/session/qr",
    response_model=ResponseEnvelope[WhatsAppSessionQRResponse],
    summary="Get WhatsApp QR pairing code",
    tags=["WhatsApp"],
)
async def get_whatsapp_qr_code(
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Fetch QR code as base64 data URL for display on user's Settings screen."""
    db = get_supabase_client()
    svc = WhatsAppService(db_client=db)
    user_id = user["id"]

    try:
        status_info = await svc.get_session_status(user_id)
        session_name = status_info.get("session_name") or svc.resolve_session_name(user_id)
        qr_code = await svc.get_session_qr(user_id, session_override=session_name)

        return {
            "data": WhatsAppSessionQRResponse(
                session_name=session_name,
                qr_code=qr_code,
                status=status_info.get("status", "SCAN_QR_CODE"),
                single_session_mode=status_info.get("single_session_mode", False),
            ),
            "message": "QR code retrieved successfully" if qr_code else "QR code not yet available. Please wait a moment.",
        }
    except Exception as exc:
        logger.error(f"Error retrieving QR code for user {user_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve QR code",
        ) from exc


@router.post(
    "/whatsapp/session/logout",
    response_model=ResponseEnvelope[Dict[str, Any]],
    summary="Disconnect user's WhatsApp session",
    tags=["WhatsApp"],
)
async def logout_whatsapp_session(
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Disconnect and logout the authenticated user's WAHA session."""
    db = get_supabase_client()
    svc = WhatsAppService(db_client=db)
    user_id = user["id"]

    try:
        resolved_session = svc.resolve_session_name(user_id)
        success = await svc.logout_session(user_id, session_override=resolved_session)
        publish_user_event(
            user_id,
            "whatsapp.session",
            {
                "session_name": resolved_session,
                "status": "NOT_CONNECTED",
                "connected": False,
                "phone_number": None,
                "push_name": None,
            },
        )
        # Clear whatsapp_number from profile
        try:
            db.table("profiles").update({"whatsapp_number": ""}).eq("id", user_id).execute()
        except Exception:
            pass

        return {
            "data": {"success": success, "session_name": resolved_session},
            "message": "WhatsApp session disconnected successfully",
        }
    except Exception as exc:
        logger.error(f"Error logging out WhatsApp session for user {user_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to disconnect WhatsApp session",
        ) from exc


# ============================================================================
# Public Webhook Endpoints (Unauthenticated per security.md)
# ============================================================================

def _verify_waha_webhook(request: Request, raw_body: bytes) -> bool:
    """Verify WAHA webhook authenticity using HMAC or shared webhook secret (fail-closed)."""
    secret = (settings.WEBHOOK_SECRET or "").strip()
    if not secret:
        return False

    hmac_sig = (request.headers.get("X-Webhook-Hmac") or "").strip()
    if hmac_sig:
        algo_name = (request.headers.get("X-Webhook-Hmac-Algorithm") or "sha512").strip().lower()
        hash_fn = hashlib.sha256 if algo_name == "sha256" else hashlib.sha512 if algo_name == "sha512" else None
        if hash_fn is None:
            return False
        expected_hex = hmac.new(secret.encode("utf-8"), raw_body, hash_fn).hexdigest()
        return hmac.compare_digest(expected_hex, hmac_sig.lower())

    header_secret = (request.headers.get("X-Webhook-Secret") or "").strip()
    if header_secret:
        return hmac.compare_digest(secret, header_secret)

    return False


def _verify_twilio_webhook(request: Request, form_params: Dict[str, Any]) -> bool:
    """Verify Twilio webhook request using X-Twilio-Signature HMAC-SHA1 (or WEBHOOK_SECRET fallback)."""
    twilio_sig = (request.headers.get("X-Twilio-Signature") or "").strip()
    auth_token = (settings.WHATSAPP_AUTH_TOKEN or "").strip()
    if twilio_sig and auth_token and auth_token != "your_twilio_auth_token":
        base_str = str(request.url) + "".join(
            f"{k}{form_params[k]}" for k in sorted(form_params.keys())
        )
        digest = hmac.new(auth_token.encode("utf-8"), base_str.encode("utf-8"), hashlib.sha1).digest()
        expected_b64 = base64.b64encode(digest).decode("ascii")
        if hmac.compare_digest(expected_b64, twilio_sig):
            return True

    secret = (settings.WEBHOOK_SECRET or "").strip()
    header_secret = (request.headers.get("X-Webhook-Secret") or "").strip()
    if secret and header_secret:
        return hmac.compare_digest(secret, header_secret)

    return False


@router.post(
    "/webhooks/whatsapp",
    summary="WhatsApp provider webhook receiver",
    tags=["Webhooks"],
)
async def receive_whatsapp_webhook(request: Request) -> Dict[str, Any]:
    """Receive verified delivery receipts and prospect inbound replies from WAHA or Twilio."""
    raw_body = await request.body()
    content_type = (request.headers.get("content-type") or "").lower()

    payload: Dict[str, Any] = {}
    is_form = "application/x-www-form-urlencoded" in content_type
    if is_form:
        try:
            payload = dict(parse_qsl(raw_body.decode("utf-8"), keep_blank_values=True))
        except Exception:
            payload = {}
    else:
        try:
            parsed = json.loads(raw_body.decode("utf-8")) if raw_body else {}
            if isinstance(parsed, dict):
                payload = parsed
        except Exception:
            payload = {}

    is_waha_event = (not is_form) and isinstance(payload, dict) and "event" in payload
    is_authorized = (
        _verify_waha_webhook(request, raw_body)
        if is_waha_event
        else _verify_twilio_webhook(request, payload)
    )
    if not is_authorized:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing webhook signature",
        )

    service = WebhookProcessorService()

    try:
        if is_waha_event:
            # WAHA Container format
            result = await service.process_waha_webhook(payload)
        else:
            # Twilio format
            result = await service.process_twilio_webhook(payload if isinstance(payload, dict) else {})

        return {
            "status": "received",
            "data": result.model_dump(),
        }
    except Exception as exc:
        logger.error(f"Error handling WhatsApp webhook: {exc}", exc_info=True)
        return {
            "status": "error",
            "message": str(exc),
        }


@router.get(
    "/webhooks/whatsapp",
    summary="Meta webhook handshake challenge",
    tags=["Webhooks"],
)
async def verify_meta_webhook(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
):
    """Respond to Meta/WhatsApp webhook verification challenge."""
    secret = (settings.WEBHOOK_SECRET or "").strip()
    if secret and (not hub_verify_token or not hmac.compare_digest(secret, hub_verify_token)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid webhook verify token",
        )
    if hub_challenge:
        return PlainTextResponse(content=hub_challenge)
    return {"status": "active"}


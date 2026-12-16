"""Bulk Outreach Draft Generation & Anti-Ban Staggered Dispatch Service (Phase 3)."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
import logging
import random
from typing import Any, Awaitable, Callable, Dict, List, Optional, Tuple

from backend.config import settings
from backend.database import get_supabase_client
from backend.models.whatsapp import (
    BatchApproveDraftsResponse,
    BatchDraftsRequest,
    MessageDirection,
    MessageStatus,
    OutreachQueueDispatchState,
    OutreachQueueDraftJobState,
    OutreachQueueItem,
    OutreachQueueResponse,
    SendApprovedBatchRequest,
)
from backend.services.discovery import DiscoveryService
from backend.services.events import publish_user_event
from backend.services.message_generator import (
    CampaignBudgetExceededError as DraftBudgetExceededError,
    LeadSuppressedError as DraftSuppressedError,
    MessageGeneratorService,
)
from backend.services.whatsapp import (
    CampaignBudgetExceededError as DeliveryBudgetExceededError,
    DailyLimitExceededError,
    LeadSuppressedError as DeliverySuppressedError,
    MessageAlreadySentError,
    MessageNotApprovedError,
    QuietHoursError,
    WhatsAppService,
)

logger = logging.getLogger("signalforge.outreach_queue")

DEFAULT_MIN_SEND_DELAY_SECONDS = 20
DEFAULT_MAX_SEND_DELAY_SECONDS = 45

TERMINAL_OR_ENGAGED_STAGES = {
    "contacted",
    "replied",
    "interested",
    "call_scheduled",
    "meeting_scheduled",
    "proposal_sent",
    "negotiation",
    "won",
    "not_interested",
    "closed_lost",
    "opted_out",
}

LIVE_MESSAGE_STATUSES = {
    MessageStatus.DRAFT.value,
    MessageStatus.PENDING_APPROVAL.value,
    MessageStatus.APPROVED.value,
    MessageStatus.QUEUED.value,
    MessageStatus.SENT.value,
    MessageStatus.DELIVERED.value,
    MessageStatus.READ.value,
}

EDITABLE_QUEUE_STATUSES = {
    MessageStatus.DRAFT.value,
    MessageStatus.PENDING_APPROVAL.value,
    MessageStatus.APPROVED.value,
}

STATUS_SORT_ORDER = {
    MessageStatus.APPROVED.value: 0,
    MessageStatus.QUEUED.value: 1,
    MessageStatus.PENDING_APPROVAL.value: 2,
    MessageStatus.DRAFT.value: 3,
    MessageStatus.FAILED.value: 4,
    MessageStatus.SENT.value: 5,
    MessageStatus.DELIVERED.value: 6,
    MessageStatus.READ.value: 7,
}

# In-process progress snapshots scoped by campaign_id so the UI sees live queue progress cleanly.
_DISPATCH_JOBS: Dict[str, Dict[str, Any]] = {}
_DRAFT_JOBS: Dict[str, Dict[str, Any]] = {}


class QueueConflictError(Exception):
    """Raised when a staggered send batch is already running for the campaign."""


class QueuePreconditionError(Exception):
    """Raised when campaign state, quiet hours, daily limit, or selection fails validation."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def _extract_campaign_quiet_hours(campaign: Dict[str, Any]) -> Tuple[Optional[str], Optional[str]]:
    wa_settings = campaign.get("whatsapp_settings")
    if isinstance(wa_settings, dict):
        return wa_settings.get("quiet_hours_start"), wa_settings.get("quiet_hours_end")
    return None, None


def _is_draft_eligible(lead: Dict[str, Any], only_qualified: bool, has_explicit_ids: bool) -> bool:
    """Determine if a reachable, unsuppressed lead should receive a fresh initial draft."""
    stage = (lead.get("pipeline_stage") or "discovered").lower()
    if has_explicit_ids:
        return True
    if stage in TERMINAL_OR_ENGAGED_STAGES:
        return False
    if not only_qualified:
        return True
    if lead.get("qualifies") or stage == "qualified":
        return True
    # Allow freshly discovered mobile/WhatsApp-verified leads that haven't been scored yet,
    # while strictly excluding leads that were scored and failed qualification.
    if lead.get("fit_score") is None and stage in ("discovered", "researched"):
        return True
    return False


def _is_lead_whatsapp_reachable(lead: Dict[str, Any]) -> bool:
    """Return True if lead has a valid WhatsApp-reachable phone and is not opted out."""
    if lead.get("is_suppressed") or lead.get("pipeline_stage") == "opted_out":
        return False

    phone_type = (lead.get("phone_type") or "").lower()
    wa_status = (lead.get("whatsapp_status") or "").lower()
    if phone_type in ("fixed_line", "toll_free"):
        return False
    if wa_status in ("not_registered", "landline"):
        return False

    e164, classified_type = DiscoveryService.classify_phone(lead.get("phone"))
    if not e164:
        return False
    return DiscoveryService.is_whatsapp_reachable_phone_type(classified_type)


class OutreachQueueService:
    """Coordinates campaign-level bulk draft generation and staggered anti-ban delivery."""

    def __init__(
        self,
        db_client: Any = None,
        message_generator: Optional[MessageGeneratorService] = None,
        whatsapp_service: Optional[WhatsAppService] = None,
        sleep_fn: Optional[Callable[[float], Awaitable[None]]] = None,
    ) -> None:
        self._db = db_client or get_supabase_client()
        self._message_generator = message_generator or MessageGeneratorService(db_client=self._db)
        self._whatsapp_service = whatsapp_service or WhatsAppService(db_client=self._db)
        self._sleep = sleep_fn or asyncio.sleep

    def _get_owned_campaign(self, campaign_id: str, user_id: str) -> Dict[str, Any]:
        camp_res = (
            self._db.table("campaigns")
            .select("*")
            .eq("id", campaign_id)
            .eq("user_id", user_id)
            .execute()
        )
        if not camp_res.data:
            raise QueuePreconditionError(
                f"Campaign '{campaign_id}' not found or access denied",
                status_code=404,
            )
        return camp_res.data[0]

    def select_draft_candidates(
        self,
        campaign: Dict[str, Any],
        request: BatchDraftsRequest,
    ) -> Dict[str, Any]:
        """Select eligible leads for initial outreach draft generation."""
        campaign_id = campaign["id"]
        status_val = (campaign.get("status") or "draft").lower()
        if status_val in ("paused", "stopped", "archived"):
            raise QueuePreconditionError(
                f"Cannot generate drafts while campaign is '{status_val}'",
                status_code=400,
            )

        leads_query = (
            self._db.table("leads")
            .select("id, business_name, phone, phone_type, whatsapp_status, fit_score, qualifies, pipeline_stage, is_suppressed")
            .eq("campaign_id", campaign_id)
        )
        if request.lead_ids:
            leads_query = leads_query.in_("id", request.lead_ids)

        leads_res = leads_query.execute()
        all_leads = leads_res.data or []
        all_leads.sort(key=lambda row: int(row.get("fit_score") or 0), reverse=True)

        msg_res = (
            self._db.table("whatsapp_messages")
            .select("lead_id, status, followup_attempt, direction")
            .eq("campaign_id", campaign_id)
            .eq("direction", MessageDirection.OUTBOUND.value)
            .eq("followup_attempt", 0)
            .execute()
        )
        existing_lead_ids = {
            m.get("lead_id")
            for m in (msg_res.data or [])
            if m.get("lead_id") and m.get("status") in LIVE_MESSAGE_STATUSES
        }

        eligible_ids: List[str] = []
        skipped_existing = 0
        skipped_unreachable = 0

        for lead in all_leads:
            lid = lead.get("id")
            if not lid:
                continue
            if lid in existing_lead_ids:
                skipped_existing += 1
                continue
            if not _is_lead_whatsapp_reachable(lead):
                skipped_unreachable += 1
                continue

            if not _is_draft_eligible(lead, request.only_qualified, bool(request.lead_ids)):
                continue

            eligible_ids.append(lid)

        selected_ids = eligible_ids[: request.limit]
        return {
            "total_eligible_leads": len(eligible_ids),
            "selected_lead_ids": selected_ids,
            "skipped_existing": skipped_existing,
            "skipped_unreachable": skipped_unreachable,
        }

    async def run_batch_draft_generation(
        self,
        campaign_id: str,
        user_id: str,
        lead_ids: List[str],
        custom_instructions: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Generate attempt-0 outreach drafts concurrently (max 4 in-flight) in background."""
        job_state: Dict[str, Any] = {
            "running": True,
            "total_requested": len(lead_ids),
            "generated_count": 0,
            "failed_count": 0,
            "last_error": None,
        }
        _DRAFT_JOBS[campaign_id] = job_state

        semaphore = asyncio.Semaphore(4)
        budget_exhausted = False

        async def _generate_one(lid: str) -> None:
            nonlocal budget_exhausted
            if budget_exhausted:
                return
            async with semaphore:
                if budget_exhausted:
                    return
                try:
                    await self._message_generator.generate_draft(
                        lead_id=lid,
                        user_id=user_id,
                        instructions=custom_instructions,
                        followup_attempt=0,
                    )
                    job_state["generated_count"] += 1
                    publish_user_event(
                        user_id,
                        "campaign.progress",
                        {
                            "campaign_id": campaign_id,
                            "phase": "drafts",
                            "draft_job_state": dict(job_state),
                        },
                    )
                except DraftBudgetExceededError as exc:
                    budget_exhausted = True
                    job_state["failed_count"] += 1
                    job_state["last_error"] = str(exc)
                    logger.warning("Stopping batch draft generation on budget limit: %s", exc)
                except DraftSuppressedError as exc:
                    job_state["failed_count"] += 1
                    logger.info("Skipped suppressed lead %s during bulk draft gen: %s", lid, exc)
                except Exception as exc:
                    job_state["failed_count"] += 1
                    job_state["last_error"] = str(exc)
                    logger.warning("Bulk draft generation failed for lead %s: %s", lid, exc)

        try:
            await asyncio.gather(*(_generate_one(lid) for lid in lead_ids))
        finally:
            job_state["running"] = False
            publish_user_event(
                user_id,
                "campaign.progress",
                {
                    "campaign_id": campaign_id,
                    "phase": "drafts",
                    "draft_job_state": dict(job_state),
                },
            )

        return dict(job_state)

    async def get_outreach_queue(self, campaign_id: str, user_id: str) -> OutreachQueueResponse:
        """Fetch campaign outreach queue joined with lead metadata and live job progress."""
        campaign = self._get_owned_campaign(campaign_id, user_id)

        leads_res = (
            self._db.table("leads")
            .select(
                "id, business_name, category, phone, phone_type, whatsapp_status, "
                "fit_score, qualifies, pipeline_stage, is_suppressed"
            )
            .eq("campaign_id", campaign_id)
            .execute()
        )
        leads_by_id: Dict[str, Dict[str, Any]] = {
            row["id"]: row for row in (leads_res.data or []) if row.get("id")
        }

        analyses_by_lead: Dict[str, str] = {}
        try:
            an_res = (
                self._db.table("ai_analyses")
                .select("lead_id, pitch_angle")
                .eq("campaign_id", campaign_id)
                .execute()
            )
            for row in an_res.data or []:
                if row.get("lead_id") and row.get("pitch_angle"):
                    analyses_by_lead[row["lead_id"]] = str(row["pitch_angle"])
        except Exception as exc:
            logger.debug("Optional ai_analyses pitch lookup notice for %s: %s", campaign_id, exc)

        msg_res = (
            self._db.table("whatsapp_messages")
            .select("*")
            .eq("campaign_id", campaign_id)
            .eq("direction", MessageDirection.OUTBOUND.value)
            .eq("followup_attempt", 0)
            .execute()
        )
        raw_messages = [
            m for m in (msg_res.data or [])
            if m.get("status") != MessageStatus.CANCELLED.value
        ]

        items: List[OutreachQueueItem] = []
        summary: Dict[str, int] = {
            "draft": 0,
            "pending_approval": 0,
            "approved": 0,
            "queued": 0,
            "sent": 0,
            "failed": 0,
        }
        leads_with_live_draft: set[str] = set()

        for msg in raw_messages:
            lid = msg.get("lead_id")
            if not lid or lid not in leads_by_id:
                continue
            status_str = str(msg.get("status") or "draft")
            if status_str in LIVE_MESSAGE_STATUSES:
                leads_with_live_draft.add(lid)

            if status_str in (MessageStatus.DELIVERED.value, MessageStatus.READ.value):
                summary["sent"] += 1
            elif status_str in summary:
                summary[status_str] += 1

            lead = leads_by_id[lid]
            items.append(
                OutreachQueueItem(
                    message_id=msg["id"],
                    lead_id=lid,
                    business_name=lead.get("business_name") or "Unknown Business",
                    category=lead.get("category"),
                    phone=msg.get("to_number") or lead.get("phone"),
                    phone_type=lead.get("phone_type") or "unknown",
                    whatsapp_status=lead.get("whatsapp_status") or "unknown",
                    fit_score=lead.get("fit_score"),
                    pipeline_stage=lead.get("pipeline_stage") or "discovered",
                    pitch_angle=analyses_by_lead.get(lid),
                    message_body=msg.get("message_body") or "",
                    status=MessageStatus(status_str),
                    error_message=msg.get("error_message"),
                    followup_attempt=int(msg.get("followup_attempt") or 0),
                    created_at=msg.get("created_at"),
                    sent_at=msg.get("sent_at"),
                )
            )

        items.sort(
            key=lambda it: (
                STATUS_SORT_ORDER.get(it.status.value, 99),
                -(int(it.fit_score or 0)),
                it.business_name.lower(),
            )
        )

        eligible_count = sum(
            1
            for lid, lead in leads_by_id.items()
            if lid not in leads_with_live_draft
            and _is_lead_whatsapp_reachable(lead)
            and _is_draft_eligible(lead, only_qualified=True, has_explicit_ids=False)
        )

        daily_sent = await self._whatsapp_service.get_daily_send_count(user_id)
        qh_start, qh_end = _extract_campaign_quiet_hours(campaign)
        quiet_active = self._whatsapp_service.is_quiet_hours(
            start_time_str=qh_start,
            end_time_str=qh_end,
        )

        live_dispatch = dict(_DISPATCH_JOBS.get(campaign_id) or {})
        dispatch_state = OutreachQueueDispatchState(
            running=bool(live_dispatch.get("running", False)),
            total_queued=int(live_dispatch.get("total_queued", 0)),
            processed_count=int(live_dispatch.get("processed_count", 0)),
            sent_count=int(live_dispatch.get("sent_count", 0)),
            failed_count=int(live_dispatch.get("failed_count", 0)),
            skipped_count=int(live_dispatch.get("skipped_count", 0)),
            current_lead_name=live_dispatch.get("current_lead_name"),
            next_send_at=live_dispatch.get("next_send_at"),
            stop_reason=live_dispatch.get("stop_reason"),
            daily_sent_count=daily_sent,
            daily_send_limit=settings.DAILY_SEND_LIMIT,
            quiet_hours_active=quiet_active,
        )

        live_draft_job = dict(_DRAFT_JOBS.get(campaign_id) or {})
        draft_job_state = OutreachQueueDraftJobState(
            running=bool(live_draft_job.get("running", False)),
            total_requested=int(live_draft_job.get("total_requested", 0)),
            generated_count=int(live_draft_job.get("generated_count", 0)),
            failed_count=int(live_draft_job.get("failed_count", 0)),
            last_error=live_draft_job.get("last_error"),
        )

        return OutreachQueueResponse(
            campaign_id=campaign_id,
            items=items,
            summary=summary,
            eligible_for_drafts_count=eligible_count,
            dispatch_state=dispatch_state,
            draft_job_state=draft_job_state,
        )

    def approve_messages(
        self,
        campaign_id: str,
        user_id: str,
        request: BatchApproveDraftsRequest,
    ) -> BatchApproveDraftsResponse:
        """Explicitly approve selected pre-send messages inside an owned campaign."""
        self._get_owned_campaign(campaign_id, user_id)

        msg_res = (
            self._db.table("whatsapp_messages")
            .select("id, status, message_body")
            .eq("campaign_id", campaign_id)
            .in_("id", request.message_ids)
            .execute()
        )
        rows = msg_res.data or []
        approved_ids: List[str] = []
        skipped = 0

        for row in rows:
            status_val = str(row.get("status") or "")
            if status_val == MessageStatus.APPROVED.value:
                approved_ids.append(row["id"])
                continue
            if status_val not in (MessageStatus.DRAFT.value, MessageStatus.PENDING_APPROVAL.value):
                skipped += 1
                continue
            if not (row.get("message_body") or "").strip():
                skipped += 1
                continue

            self._db.table("whatsapp_messages").update(
                {"status": MessageStatus.APPROVED.value}
            ).eq("id", row["id"]).eq("campaign_id", campaign_id).execute()
            approved_ids.append(row["id"])

        return BatchApproveDraftsResponse(
            campaign_id=campaign_id,
            approved_count=len(approved_ids),
            skipped_count=skipped + max(0, len(request.message_ids) - len(rows)),
            approved_message_ids=approved_ids,
            message=f"Approved {len(approved_ids)} draft(s) for outreach dispatch",
        )

    async def prepare_staggered_send(
        self,
        campaign_id: str,
        user_id: str,
        request: SendApprovedBatchRequest,
    ) -> Dict[str, Any]:
        """Validate campaign, quota, quiet hours, and collect approved message targets."""
        existing_job = _DISPATCH_JOBS.get(campaign_id)
        if existing_job and existing_job.get("running"):
            raise QueueConflictError(
                "A staggered send batch is already running for this campaign."
            )

        campaign = self._get_owned_campaign(campaign_id, user_id)
        camp_status = (campaign.get("status") or "").lower()
        if camp_status in ("paused", "stopped", "archived"):
            raise QueuePreconditionError(
                f"Campaign is '{camp_status}'. Resume it before dispatching outreach.",
                status_code=400,
            )

        if getattr(self._whatsapp_service, "provider", "waha") == "waha":
            session_info = await self._whatsapp_service.get_session_status(user_id)
            if not session_info.get("connected"):
                raise QueuePreconditionError(
                    "WhatsApp is offline. Connect your phone in Settings -> WhatsApp Connection before sending.",
                    status_code=400,
                )

        qh_start, qh_end = _extract_campaign_quiet_hours(campaign)
        quiet_active = self._whatsapp_service.is_quiet_hours(
            start_time_str=qh_start,
            end_time_str=qh_end,
        )
        if quiet_active and not request.ignore_quiet_hours:
            raise QueuePreconditionError(
                "Cannot start staggered outreach during quiet hours (21:00 - 09:00 IST).",
                status_code=422,
            )

        daily_sent = await self._whatsapp_service.get_daily_send_count(user_id)
        daily_remaining = max(0, settings.DAILY_SEND_LIMIT - daily_sent)
        if daily_remaining <= 0:
            raise QueuePreconditionError(
                f"Daily send limit of {settings.DAILY_SEND_LIMIT} messages reached for today.",
                status_code=429,
            )

        msg_query = (
            self._db.table("whatsapp_messages")
            .select("id, lead_id, status")
            .eq("campaign_id", campaign_id)
            .eq("direction", MessageDirection.OUTBOUND.value)
            .eq("followup_attempt", 0)
            .eq("status", MessageStatus.APPROVED.value)
        )
        if request.message_ids:
            msg_query = msg_query.in_("id", request.message_ids)

        msg_res = msg_query.execute()
        approved_rows = msg_res.data or []
        approved_ids = [r["id"] for r in approved_rows if r.get("id")]

        wa_settings = campaign.get("whatsapp_settings") if isinstance(campaign.get("whatsapp_settings"), dict) else {}
        min_delay = (
            request.min_delay_seconds
            if request.min_delay_seconds is not None
            else int(wa_settings.get("min_send_delay_seconds", DEFAULT_MIN_SEND_DELAY_SECONDS))
        )
        max_delay = (
            request.max_delay_seconds
            if request.max_delay_seconds is not None
            else int(wa_settings.get("max_send_delay_seconds", DEFAULT_MAX_SEND_DELAY_SECONDS))
        )
        if max_delay < min_delay:
            max_delay = min_delay

        return {
            "campaign": campaign,
            "approved_message_ids": approved_ids[:daily_remaining],
            "total_approved_found": len(approved_ids),
            "daily_remaining": daily_remaining,
            "quiet_hours_active": quiet_active,
            "min_delay_seconds": min_delay,
            "max_delay_seconds": max_delay,
        }

    async def run_staggered_dispatch(
        self,
        campaign_id: str,
        user_id: str,
        message_ids: List[str],
        ignore_quiet_hours: bool = False,
        min_delay_seconds: int = DEFAULT_MIN_SEND_DELAY_SECONDS,
        max_delay_seconds: int = DEFAULT_MAX_SEND_DELAY_SECONDS,
    ) -> Dict[str, Any]:
        """Dispatch approved messages sequentially with anti-ban random delay (default 20-45s)."""
        job_state: Dict[str, Any] = {
            "running": True,
            "total_queued": len(message_ids),
            "processed_count": 0,
            "sent_count": 0,
            "failed_count": 0,
            "skipped_count": 0,
            "current_lead_name": None,
            "next_send_at": None,
            "stop_reason": None,
        }
        _DISPATCH_JOBS[campaign_id] = job_state

        try:
            # Move draft/discovery_complete campaign to active as outbound outreach starts
            camp_check = (
                self._db.table("campaigns")
                .select("id, status, whatsapp_settings")
                .eq("id", campaign_id)
                .eq("user_id", user_id)
                .execute()
            )
            campaign_row = camp_check.data[0] if camp_check.data else {}
            if (campaign_row.get("status") or "").lower() in ("draft", "discovery_complete", "auditing"):
                self._db.table("campaigns").update({"status": "active"}).eq("id", campaign_id).execute()

            leads_res = (
                self._db.table("leads")
                .select("id, business_name")
                .eq("campaign_id", campaign_id)
                .execute()
            )
            lead_names = {r["id"]: r.get("business_name") for r in (leads_res.data or []) if r.get("id")}

            msg_res = (
                self._db.table("whatsapp_messages")
                .select("id, lead_id")
                .eq("campaign_id", campaign_id)
                .in_("id", message_ids)
                .execute()
            )
            lead_by_msg = {r["id"]: r.get("lead_id") for r in (msg_res.data or []) if r.get("id")}

            for idx, msg_id in enumerate(message_ids):
                # 1. Re-check campaign status on every iteration so Pause stops batch immediately
                c_res = (
                    self._db.table("campaigns")
                    .select("status, whatsapp_settings")
                    .eq("id", campaign_id)
                    .eq("user_id", user_id)
                    .execute()
                )
                curr_camp = c_res.data[0] if c_res.data else {}
                curr_status = (curr_camp.get("status") or "").lower()
                if curr_status in ("paused", "stopped", "archived"):
                    job_state["stop_reason"] = f"Stopped because campaign is {curr_status}"
                    job_state["skipped_count"] += len(message_ids) - idx
                    break

                # 2. Re-check quiet hours on every iteration
                qh_start, qh_end = _extract_campaign_quiet_hours(curr_camp or campaign_row)
                if not ignore_quiet_hours and self._whatsapp_service.is_quiet_hours(
                    start_time_str=qh_start,
                    end_time_str=qh_end,
                ):
                    job_state["stop_reason"] = "Stopped cleanly at quiet hours boundary"
                    job_state["skipped_count"] += len(message_ids) - idx
                    break

                # 3. Re-check daily quota
                daily_sent = await self._whatsapp_service.get_daily_send_count(user_id)
                if daily_sent >= settings.DAILY_SEND_LIMIT:
                    job_state["stop_reason"] = f"Daily send limit ({settings.DAILY_SEND_LIMIT}) reached"
                    job_state["skipped_count"] += len(message_ids) - idx
                    break

                lid = lead_by_msg.get(msg_id)
                job_state["current_lead_name"] = lead_names.get(lid, "Prospect") if lid else "Prospect"

                try:
                    await self._whatsapp_service.send_message(
                        message_id=msg_id,
                        user_id=user_id,
                        ignore_quiet_hours=ignore_quiet_hours,
                    )
                    job_state["sent_count"] += 1
                except (QuietHoursError, DailyLimitExceededError) as stop_exc:
                    job_state["stop_reason"] = str(stop_exc)
                    job_state["skipped_count"] += len(message_ids) - idx
                    break
                except (MessageAlreadySentError, MessageNotApprovedError) as skip_exc:
                    job_state["skipped_count"] += 1
                    logger.info("Skipped message %s in staggered send: %s", msg_id, skip_exc)
                except (DeliverySuppressedError, DeliveryBudgetExceededError, ValueError, Exception) as fail_exc:
                    job_state["failed_count"] += 1
                    logger.warning("Failed sending message %s in staggered batch: %s", msg_id, fail_exc)

                job_state["processed_count"] += 1
                publish_user_event(
                    user_id,
                    "campaign.progress",
                    {
                        "campaign_id": campaign_id,
                        "phase": "dispatch",
                        "dispatch_state": dict(job_state),
                    },
                )

                # Anti-ban random delay before the next outbound message
                if idx < len(message_ids) - 1 and max_delay_seconds > 0:
                    delay = random.uniform(min_delay_seconds, max_delay_seconds)
                    job_state["next_send_at"] = (
                        datetime.now(timezone.utc) + timedelta(seconds=delay)
                    ).isoformat()
                    await self._sleep(delay)
                    job_state["next_send_at"] = None

        finally:
            job_state["running"] = False
            job_state["current_lead_name"] = None
            job_state["next_send_at"] = None
            publish_user_event(
                user_id,
                "campaign.progress",
                {
                    "campaign_id": campaign_id,
                    "phase": "dispatch",
                    "dispatch_state": dict(job_state),
                },
            )

        return dict(job_state)

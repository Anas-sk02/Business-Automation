from datetime import datetime, timezone
import logging
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks, status

from backend.database import supabase, has_migration_003_columns
from backend.dependencies import get_current_user, get_owned_campaign
from backend.models.campaign import (
    CreateCampaignRequest,
    UpdateCampaignRequest,
    CampaignResponse,
)
from backend.models.discovery import (
    StartDiscoveryResponse,
    DiscoveryStatusResponse,
)
from backend.models.audit import BatchAuditResponse
from backend.models.analysis import BatchAnalysisRequest, BatchAnalysisResponse
from backend.models.common import ResponseEnvelope, PaginatedEnvelope
from backend.models.whatsapp import (
    BatchApproveDraftsRequest,
    BatchApproveDraftsResponse,
    BatchDraftsRequest,
    BatchDraftsResponse,
    OutreachQueueResponse,
    SendApprovedBatchRequest,
    SendApprovedBatchResponse,
)
from backend.services.discovery import DiscoveryService, get_user_semaphore
from backend.services.audit import AuditService
from backend.services.ai_analysis import AIAnalysisService
from backend.services.outreach_queue import (
    OutreachQueueService,
    QueueConflictError,
    QueuePreconditionError,
)
from backend.services.whatsapp import WhatsAppService

logger = logging.getLogger("signalforge.campaigns")
router = APIRouter()


@router.post("", response_model=ResponseEnvelope[CampaignResponse], status_code=201)
async def create_campaign(
    request: CreateCampaignRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[CampaignResponse]:
    """Create a new campaign scoped to the authenticated user."""
    payload = request.model_dump()
    payload["user_id"] = user["id"]
    payload["status"] = "draft"
    payload["service_category"] = request.service_category.value
    payload["outreach_tone"] = request.outreach_tone.value
    payload["custom_pitch_goal"] = (request.custom_pitch_goal or "").strip()

    wa_settings = request.whatsapp_settings.model_dump()
    wa_settings["whatsapp_only"] = bool(request.whatsapp_only)
    wa_settings["service_category"] = payload["service_category"]
    wa_settings["outreach_tone"] = payload["outreach_tone"]
    if payload["custom_pitch_goal"]:
        wa_settings["custom_pitch_goal"] = payload["custom_pitch_goal"]
    payload["whatsapp_settings"] = wa_settings

    if not has_migration_003_columns(supabase)["campaigns_ext"]:
        for col in ("whatsapp_only", "service_category", "custom_pitch_goal", "outreach_tone"):
            payload.pop(col, None)

    try:
        response = supabase.table("campaigns").insert(payload).execute()
        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Failed to create campaign record",
            )
        created_campaign = response.data[0]
        return ResponseEnvelope(
            data=CampaignResponse(**created_campaign),
            message="Campaign created successfully",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error creating campaign for user {user['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="An error occurred while creating the campaign",
        ) from exc


@router.get("", response_model=PaginatedEnvelope[CampaignResponse])
async def list_campaigns(
    user: Dict[str, Any] = Depends(get_current_user),
    page: int = Query(default=1, ge=1, description="Page number"),
    page_size: int = Query(default=20, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(default=None, description="Filter by status"),
) -> PaginatedEnvelope[CampaignResponse]:
    """List all campaigns belonging to the authenticated user with pagination."""
    try:
        query = (
            supabase.table("campaigns")
            .select("*", count="exact")
            .eq("user_id", user["id"])
        )

        if status:
            query = query.eq("status", status)

        start = (page - 1) * page_size
        end = start + page_size - 1

        response = query.order("created_at", desc=True).range(start, end).execute()
        total_count = response.count if response.count is not None else len(response.data or [])
        items = [CampaignResponse(**row) for row in (response.data or [])]

        return PaginatedEnvelope(
            data=items,
            total=total_count,
            page=page,
            page_size=page_size,
        )
    except Exception as exc:
        logger.error(f"Error listing campaigns for user {user['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve campaigns",
        ) from exc


@router.get("/{id}", response_model=ResponseEnvelope[CampaignResponse])
async def get_campaign(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
) -> ResponseEnvelope[CampaignResponse]:
    """Get single campaign by ID (strictly owned by current user)."""
    return ResponseEnvelope(
        data=CampaignResponse(**campaign),
        message="Campaign retrieved successfully",
    )


@router.put("/{id}", response_model=ResponseEnvelope[CampaignResponse])
async def update_campaign(
    request: UpdateCampaignRequest,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[CampaignResponse]:
    """Update campaign settings for owned campaign."""
    update_data = {
        k: v for k, v in request.model_dump(mode="json", exclude_unset=True).items() if v is not None
    }
    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No valid fields provided to update",
        )

    if "custom_pitch_goal" in update_data:
        update_data["custom_pitch_goal"] = str(update_data["custom_pitch_goal"]).strip()

    ext_keys = ("whatsapp_only", "service_category", "custom_pitch_goal", "outreach_tone")
    if "whatsapp_settings" in update_data or any(k in update_data for k in ext_keys):
        merged_wa = dict(campaign.get("whatsapp_settings") or {})
        if isinstance(update_data.get("whatsapp_settings"), dict):
            merged_wa.update(update_data["whatsapp_settings"])
        for k in ext_keys:
            if k in update_data:
                merged_wa[k] = update_data[k]
        update_data["whatsapp_settings"] = merged_wa

    if not has_migration_003_columns(supabase)["campaigns_ext"]:
        for col in ext_keys:
            update_data.pop(col, None)

    try:
        response = (
            supabase.table("campaigns")
            .update(update_data)
            .eq("id", campaign["id"])
            .eq("user_id", user["id"])
            .execute()
        )
        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Campaign not found to update",
            )
        return ResponseEnvelope(
            data=CampaignResponse(**response.data[0]),
            message="Campaign updated successfully",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error updating campaign {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to update campaign",
        ) from exc


@router.delete("/{id}", response_model=ResponseEnvelope[Dict[str, str]])
async def delete_campaign(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[Dict[str, str]]:
    """Delete a campaign and cascade its associated data."""
    try:
        supabase.table("campaigns").delete().eq("id", campaign["id"]).eq("user_id", user["id"]).execute()
        return ResponseEnvelope(
            data={"id": campaign["id"]},
            message="Campaign deleted successfully",
        )
    except Exception as exc:
        logger.error(f"Error deleting campaign {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to delete campaign",
        ) from exc


@router.post("/{id}/pause", response_model=ResponseEnvelope[CampaignResponse])
async def pause_campaign(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[CampaignResponse]:
    """Pause an active campaign."""
    current_status = campaign.get("status")
    if current_status == "completed":
        raise HTTPException(
            status_code=400,
            detail="Cannot pause a completed campaign",
        )
    if current_status == "draft":
        raise HTTPException(
            status_code=400,
            detail="Cannot pause a draft campaign",
        )

    try:
        response = (
            supabase.table("campaigns")
            .update({"status": "paused"})
            .eq("id", campaign["id"])
            .eq("user_id", user["id"])
            .execute()
        )
        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Failed to pause campaign record",
            )
        return ResponseEnvelope(
            data=CampaignResponse(**response.data[0]),
            message="Campaign paused successfully",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error pausing campaign {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to pause campaign",
        ) from exc


@router.post("/{id}/resume", response_model=ResponseEnvelope[CampaignResponse])
async def resume_campaign(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[CampaignResponse]:
    """Resume a paused campaign."""
    current_status = campaign.get("status")
    if current_status in ("draft", "completed"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot resume a campaign with status '{current_status}'",
        )

    try:
        response = (
            supabase.table("campaigns")
            .update({"status": "active"})
            .eq("id", campaign["id"])
            .eq("user_id", user["id"])
            .execute()
        )
        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Failed to resume campaign record",
            )
        return ResponseEnvelope(
            data=CampaignResponse(**response.data[0]),
            message="Campaign resumed successfully",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error resuming campaign {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to resume campaign",
        ) from exc


@router.post(
    "/{id}/start-discovery",
    response_model=ResponseEnvelope[StartDiscoveryResponse],
    status_code=202,
)
async def start_discovery(
    background_tasks: BackgroundTasks,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[StartDiscoveryResponse]:
    """Initiate Google Places business discovery background job for an owned campaign."""
    campaign_id = campaign["id"]
    current_status = campaign.get("status")

    if current_status in ("discovering", "auditing"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot start discovery while campaign is in '{current_status}' state",
        )
    if current_status == "completed":
        raise HTTPException(
            status_code=400,
            detail="Cannot run discovery on a completed campaign",
        )

    # Concurrency limit check: 1 discovery per user at a time (docs/decisions.md Section 9)
    # Check in-memory semaphore lock and active database jobs
    user_sem = await get_user_semaphore(user["id"])
    if user_sem.locked():
        raise HTTPException(
            status_code=400,
            detail="Another discovery job is currently in progress for this user. Only 1 concurrent discovery is allowed.",
        )

    try:
        active_discovering = (
            supabase.table("campaigns")
            .select("id")
            .eq("user_id", user["id"])
            .eq("status", "discovering")
            .execute()
        )
        if active_discovering.data:
            raise HTTPException(
                status_code=400,
                detail="Another discovery job is currently in progress for this user. Only 1 concurrent discovery is allowed.",
            )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error checking active discovery jobs for user {user['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to initiate discovery job",
        ) from exc

    # Generate queries to establish total query count
    industry = campaign.get("industry_label") or campaign.get("industry", "")
    location = campaign.get("location", "")
    keywords = campaign.get("keywords") or []

    try:
        queries = DiscoveryService.generate_queries(industry, location, keywords)
    except Exception as exc:
        logger.error(f"Failed generating discovery queries for campaign {campaign_id}: {exc}")
        raise HTTPException(
            status_code=400,
            detail=f"Unable to generate discovery queries: {exc}",
        ) from exc

    # Update DB state to discovering per decisions.md Section 9, resetting completed_at
    now_iso = datetime.now(timezone.utc).isoformat()
    try:
        update_res = (
            supabase.table("campaigns")
            .update({
                "status": "discovering",
                "discovery_queries_total": len(queries),
                "discovery_queries_completed": 0,
                "started_at": now_iso,
                "completed_at": None,
            })
            .eq("id", campaign_id)
            .eq("user_id", user["id"])
            .execute()
        )
        if not update_res.data:
            raise HTTPException(
                status_code=500,
                detail="Failed to update campaign discovery status",
            )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error updating campaign {campaign_id} status to discovering: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to start discovery",
        ) from exc

    # Dispatch background worker
    discovery_service = DiscoveryService()
    background_tasks.add_task(
        discovery_service.run_discovery_job,
        campaign_id=campaign_id,
        user_id=user["id"],
        queries=queries,
    )

    estimated_duration = max(len(queries) * 2, 5)
    return ResponseEnvelope(
        data=StartDiscoveryResponse(
            campaign_id=campaign_id,
            status="discovering",
            queries_total=len(queries),
            target_leads=int(campaign.get("target_leads") or 50),
            estimated_duration_seconds=estimated_duration,
            message="Discovery task started in background",
        ),
        message="Discovery task accepted and running in background",
    )


@router.get(
    "/{id}/status",
    response_model=ResponseEnvelope[DiscoveryStatusResponse],
)
async def get_discovery_status(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
) -> ResponseEnvelope[DiscoveryStatusResponse]:
    """Retrieve discovery execution progress, metrics, and budget status."""
    is_near_budget = DiscoveryService.is_near_budget_limit(campaign)
    status_data = DiscoveryStatusResponse(
        campaign_id=campaign["id"],
        status=campaign.get("status", "draft"),
        discovery_queries_total=int(campaign.get("discovery_queries_total") or 0),
        discovery_queries_completed=int(campaign.get("discovery_queries_completed") or 0),
        total_leads_found=int(campaign.get("total_leads_found") or 0),
        target_leads=int(campaign.get("target_leads") or 50),
        spent_amount=float(campaign.get("spent_amount") or 0.0),
        max_budget=float(campaign.get("max_budget") or 0.0),
        is_near_budget=is_near_budget,
        started_at=campaign.get("started_at"),
        completed_at=campaign.get("completed_at"),
    )
    return ResponseEnvelope(
        data=status_data,
        message="Discovery status retrieved successfully",
    )


@router.post(
    "/{id}/start-audit",
    response_model=ResponseEnvelope[BatchAuditResponse],
    status_code=status.HTTP_202_ACCEPTED,
)
async def start_batch_campaign_audit(
    background_tasks: BackgroundTasks,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[BatchAuditResponse]:
    """Initiate batch website audits for all eligible leads in an owned campaign.

    Per decisions.md Section 4 & 9:
    - Path: POST /api/campaigns/{id}/start-audit (202 Accepted).
    - Concurrency limited via AUDIT_SEMAPHORE.
    - Transitions un-audited leads to 'research_pending' and executes audit jobs.
    """
    campaign_id = campaign["id"]
    user_id = user["id"]

    try:
        # Find leads in campaign eligible for audit (capped at 100 per batch)
        leads_res = (
            supabase.table("leads")
            .select("id, pipeline_stage")
            .eq("campaign_id", campaign_id)
            .in_("pipeline_stage", ["discovered", "research_pending"])
            .limit(100)
            .execute()
        )
        eligible_leads = leads_res.data or []
        lead_ids = [l["id"] for l in eligible_leads]

        if not lead_ids:
            return ResponseEnvelope(
                data=BatchAuditResponse(
                    campaign_id=campaign_id,
                    leads_queued=0,
                    message="No eligible leads found for auditing",
                ),
                message="No leads to audit",
            )

        # Mark all selected leads as research_pending immediately
        now_iso = datetime.now(timezone.utc).isoformat()
        supabase.table("leads").update({
            "pipeline_stage": "research_pending",
            "updated_at": now_iso,
        }).in_("id", lead_ids).execute()

        audit_service = AuditService(db_client=supabase)

        async def _run_batch(l_ids: List[str], u_id: str):
            for lid in l_ids:
                try:
                    await audit_service.audit_lead_website(lid, u_id)
                except Exception as e:
                    logger.warning(f"Batch audit failed for lead {lid}: {e}")

        background_tasks.add_task(_run_batch, lead_ids, user_id)

        return ResponseEnvelope(
            data=BatchAuditResponse(
                campaign_id=campaign_id,
                leads_queued=len(lead_ids),
                message=f"Queued audits for {len(lead_ids)} lead(s) in background",
            ),
            message="Batch audit initiated successfully",
        )
    except Exception as exc:
        logger.error(f"Error starting batch audit for campaign {campaign_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to initiate batch audit for campaign",
        ) from exc


@router.post(
    "/{id}/analyze",
    response_model=ResponseEnvelope[BatchAnalysisResponse],
    status_code=status.HTTP_202_ACCEPTED,
)
async def start_batch_campaign_analysis(
    background_tasks: BackgroundTasks,
    request: Optional[BatchAnalysisRequest] = None,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[BatchAnalysisResponse]:
    """Initiate batch AI analysis for eligible leads in an owned campaign.

    Per decisions.md Section 4:
    - Path: POST /api/campaigns/{id}/analyze (batch, 202 Accepted).
    - Queues AIAnalysisService.analyze_campaign_leads in BackgroundTasks.
    """
    campaign_id = campaign["id"]
    user_id = user["id"]
    req = request or BatchAnalysisRequest()

    current_status = campaign.get("status", "draft")
    if current_status in ("paused", "stopped", "archived"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot run AI analysis while campaign is in '{current_status}' state",
        )

    try:
        # Check eligible leads in campaign
        leads_query = (
            supabase.table("leads")
            .select("id, pipeline_stage")
            .eq("campaign_id", campaign_id)
        )
        if req.lead_ids:
            leads_query = leads_query.in_("id", req.lead_ids)
        else:
            leads_query = leads_query.in_("pipeline_stage", ["researched", "discovered"])

        leads_res = leads_query.limit(req.limit).execute()
        candidate_leads = leads_res.data or []
        candidate_ids = [l["id"] for l in candidate_leads]

        if not candidate_ids:
            return ResponseEnvelope(
                data=BatchAnalysisResponse(
                    campaign_id=campaign_id,
                    total_eligible_leads=0,
                    analyses_enqueued=0,
                    status="completed",
                    message="No eligible leads found for AI analysis",
                ),
                message="No leads to analyze",
            )

        analysis_service = AIAnalysisService(db_client=supabase)
        background_tasks.add_task(
            analysis_service.analyze_campaign_leads,
            campaign_id,
            user_id,
            candidate_ids,
            req.limit,
        )

        return ResponseEnvelope(
            data=BatchAnalysisResponse(
                campaign_id=campaign_id,
                total_eligible_leads=len(candidate_ids),
                analyses_enqueued=len(candidate_ids),
                status="accepted",
                message=f"Queued AI analysis for {len(candidate_ids)} lead(s) in background",
            ),
            message="Batch AI analysis initiated successfully",
        )
    except Exception as exc:
        logger.error(f"Error starting batch AI analysis for campaign {campaign_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to initiate batch AI analysis for campaign",
        ) from exc


@router.post(
    "/{id}/verify-whatsapp",
    response_model=ResponseEnvelope[Dict[str, Any]],
    status_code=status.HTTP_200_OK,
)
async def verify_campaign_whatsapp_numbers(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[Dict[str, Any]]:
    """Classify line types and verify WhatsApp registration via WAHA for campaign leads."""
    try:
        wa_service = WhatsAppService(db_client=supabase)
        stats = await wa_service.verify_campaign_leads(campaign["id"], user["id"])
        return ResponseEnvelope(
            data=stats,
            message=(
                f"Verified {stats['verified']} WhatsApp numbers "
                f"({stats['not_registered']} not on WhatsApp, {stats['landlines_flagged']} landlines)"
                if stats.get("connected")
                else f"Checked {stats['checked']} numbers ({stats['landlines_flagged']} landlines flagged; connect WhatsApp for live registration check)"
            ),
        )
    except Exception as exc:
        logger.error(f"Error verifying WhatsApp numbers for campaign {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="Failed to verify campaign WhatsApp numbers",
        ) from exc


@router.post(
    "/{id}/generate-drafts",
    response_model=ResponseEnvelope[BatchDraftsResponse],
    status_code=status.HTTP_202_ACCEPTED,
)
async def generate_campaign_drafts(
    background_tasks: BackgroundTasks,
    request: Optional[BatchDraftsRequest] = None,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[BatchDraftsResponse]:
    """Queue bulk AI draft generation for eligible WhatsApp-reachable leads in an owned campaign."""
    req = request or BatchDraftsRequest()
    campaign_id = campaign["id"]
    user_id = user["id"]
    queue_service = OutreachQueueService(db_client=supabase)

    try:
        selection = queue_service.select_draft_candidates(campaign, req)
    except QueuePreconditionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        logger.error(f"Error selecting draft candidates for {campaign_id}: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to prepare bulk draft generation") from exc

    selected_ids = selection["selected_lead_ids"]
    if not selected_ids:
        return ResponseEnvelope(
            data=BatchDraftsResponse(
                campaign_id=campaign_id,
                total_eligible_leads=0,
                drafts_enqueued=0,
                skipped_existing=selection["skipped_existing"],
                skipped_unreachable=selection["skipped_unreachable"],
                status="completed",
                message="No new eligible leads need outreach drafts",
            ),
            message="No new eligible leads found",
        )

    background_tasks.add_task(
        queue_service.run_batch_draft_generation,
        campaign_id,
        user_id,
        selected_ids,
        req.custom_instructions,
    )

    return ResponseEnvelope(
        data=BatchDraftsResponse(
            campaign_id=campaign_id,
            total_eligible_leads=selection["total_eligible_leads"],
            drafts_enqueued=len(selected_ids),
            skipped_existing=selection["skipped_existing"],
            skipped_unreachable=selection["skipped_unreachable"],
            status="accepted",
            message=f"Generating personalized drafts for {len(selected_ids)} lead(s) in background",
        ),
        message="Bulk draft generation initiated",
    )


@router.get(
    "/{id}/outreach-queue",
    response_model=ResponseEnvelope[OutreachQueueResponse],
)
async def get_campaign_outreach_queue(
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[OutreachQueueResponse]:
    """Retrieve pre-send drafts, approvals, sent items, and live staggered send progress."""
    queue_service = OutreachQueueService(db_client=supabase)
    try:
        queue_data = await queue_service.get_outreach_queue(campaign["id"], user["id"])
        return ResponseEnvelope(
            data=queue_data,
            message="Outreach queue retrieved successfully",
        )
    except QueuePreconditionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        logger.error(f"Error retrieving outreach queue for {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to retrieve outreach queue") from exc


@router.post(
    "/{id}/outreach-queue/approve",
    response_model=ResponseEnvelope[BatchApproveDraftsResponse],
)
async def approve_campaign_queue_drafts(
    request: BatchApproveDraftsRequest,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[BatchApproveDraftsResponse]:
    """Explicitly approve selected pre-send drafts for a campaign."""
    queue_service = OutreachQueueService(db_client=supabase)
    try:
        res = queue_service.approve_messages(campaign["id"], user["id"], request)
        return ResponseEnvelope(
            data=res,
            message=res.message,
        )
    except QueuePreconditionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        logger.error(f"Error approving queue drafts for {campaign['id']}: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to approve selected drafts") from exc


@router.post(
    "/{id}/send-approved",
    response_model=ResponseEnvelope[SendApprovedBatchResponse],
    status_code=status.HTTP_202_ACCEPTED,
)
async def send_approved_campaign_messages(
    background_tasks: BackgroundTasks,
    request: Optional[SendApprovedBatchRequest] = None,
    campaign: Dict[str, Any] = Depends(get_owned_campaign),
    user: Dict[str, Any] = Depends(get_current_user),
) -> ResponseEnvelope[SendApprovedBatchResponse]:
    """Start anti-ban staggered background dispatch (20-45s delay) for approved campaign messages."""
    req = request or SendApprovedBatchRequest()
    campaign_id = campaign["id"]
    user_id = user["id"]
    queue_service = OutreachQueueService(db_client=supabase)

    try:
        prep = await queue_service.prepare_staggered_send(campaign_id, user_id, req)
    except QueueConflictError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except QueuePreconditionError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        logger.error(f"Error preparing staggered send for {campaign_id}: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to prepare staggered outreach send") from exc

    approved_ids = prep["approved_message_ids"]
    if not approved_ids:
        return ResponseEnvelope(
            data=SendApprovedBatchResponse(
                campaign_id=campaign_id,
                queued_count=0,
                daily_remaining=prep["daily_remaining"],
                quiet_hours_active=prep["quiet_hours_active"],
                min_delay_seconds=prep["min_delay_seconds"],
                max_delay_seconds=prep["max_delay_seconds"],
                status="completed",
                message="No approved messages ready for dispatch",
            ),
            message="No approved messages ready to send",
        )

    background_tasks.add_task(
        queue_service.run_staggered_dispatch,
        campaign_id,
        user_id,
        approved_ids,
        req.ignore_quiet_hours,
        prep["min_delay_seconds"],
        prep["max_delay_seconds"],
    )

    return ResponseEnvelope(
        data=SendApprovedBatchResponse(
            campaign_id=campaign_id,
            queued_count=len(approved_ids),
            daily_remaining=prep["daily_remaining"],
            quiet_hours_active=prep["quiet_hours_active"],
            min_delay_seconds=prep["min_delay_seconds"],
            max_delay_seconds=prep["max_delay_seconds"],
            status="accepted",
            message=(
                f"Queued {len(approved_ids)} approved message(s) for staggered dispatch "
                f"({prep['min_delay_seconds']}-{prep['max_delay_seconds']}s gap)"
            ),
        ),
        message="Staggered outreach dispatch started",
    )




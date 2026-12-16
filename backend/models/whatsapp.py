"""Pydantic models and schemas for WhatsApp messages, drafts, and webhooks."""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class MessageDirection(str, Enum):
    OUTBOUND = "outbound"
    INBOUND = "inbound"


class MessageType(str, Enum):
    TEXT = "text"
    TEMPLATE = "template"
    IMAGE = "image"
    DOCUMENT = "document"


class MessageStatus(str, Enum):
    DRAFT = "draft"
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    QUEUED = "queued"
    SENT = "sent"
    DELIVERED = "delivered"
    READ = "read"
    FAILED = "failed"
    CANCELLED = "cancelled"


class ReplyClassification(str, Enum):
    INTERESTED = "interested"
    WANTS_INFO = "wants_info"
    PRICING_REQUEST = "pricing_request"
    MEETING_REQUEST = "meeting_request"
    NOT_INTERESTED = "not_interested"
    NOT_NOW = "not_now"
    WRONG_NUMBER = "wrong_number"
    OPT_OUT = "opt_out"
    UNCLEAR = "unclear"


class WhatsAppMessageResponse(BaseModel):
    """Schema for a single stored WhatsApp message record."""

    id: str
    lead_id: str
    campaign_id: str
    wa_message_id: Optional[str] = None
    direction: MessageDirection
    from_number: Optional[str] = None
    to_number: Optional[str] = None
    template_name: Optional[str] = None
    template_variables: Dict[str, Any] = Field(default_factory=dict)
    message_body: str
    message_type: MessageType = MessageType.TEXT
    status: MessageStatus
    error_message: Optional[str] = None
    reply_classification: Optional[ReplyClassification] = None
    classification_confidence: Optional[float] = None
    followup_attempt: int = 0
    is_followup: bool = False
    conversation_cost: float = 0.0
    created_at: datetime
    sent_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None


class GeneratedOutreachMessage(BaseModel):
    """Raw structured output produced by AI client."""

    message_body: str
    template_name: Optional[str] = "business_website_intro"
    template_variables: Dict[str, Any] = Field(default_factory=dict)
    evidence_cited: List[str] = Field(default_factory=list)


class GenerateDraftRequest(BaseModel):
    """Request payload to generate an AI outreach message draft."""

    lead_id: Optional[str] = None
    template_name: Optional[str] = None
    instructions: Optional[str] = Field(
        default=None,
        description="Optional custom user instruction for tone or specific offer",
    )


class SendMessageRequest(BaseModel):
    """Optional request payload when dispatching an approved message."""

    message_id: Optional[str] = Field(
        default=None,
        description="Optional explicit message UUID. If omitted, active approved draft is sent.",
    )
    ignore_quiet_hours: bool = Field(
        default=False,
        description="Set to true to explicitly override quiet hours safeguard for manual testing/send.",
    )


class UpdateDraftRequest(BaseModel):
    """Request payload to manually edit a draft message body or status."""

    message_body: str = Field(..., min_length=1, max_length=2000)
    template_variables: Optional[Dict[str, Any]] = None
    status: Optional[MessageStatus] = None

    @field_validator("message_body")
    @classmethod
    def validate_message_body(cls, value: str) -> str:
        """Ensure message body is not blank whitespace."""
        clean = value.strip()
        if not clean:
            raise ValueError("message_body cannot be empty or purely whitespace")
        return clean

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: Optional[MessageStatus]) -> Optional[MessageStatus]:
        """Ensure status transitions during draft editing stay within allowable pre-send states."""
        if value is not None and value not in (
            MessageStatus.DRAFT,
            MessageStatus.PENDING_APPROVAL,
            MessageStatus.APPROVED,
        ):
            raise ValueError(
                f"Draft status can only be set to 'draft', 'pending_approval', or 'approved'; got '{value.value}'"
            )
        return value


class WhatsAppDraftResponse(BaseModel):
    """Response returned when an outreach message draft is created or updated."""

    message: WhatsAppMessageResponse
    lead_id: str
    lead_name: str
    recipient_phone: Optional[str] = None
    evidence_cited: List[str] = Field(default_factory=list)
    estimated_cost_inr: float = 0.0
    status: MessageStatus = MessageStatus.DRAFT


class SendMessageResponse(BaseModel):
    """Response returned when an approved message is dispatched."""

    message: WhatsAppMessageResponse
    lead_id: str
    recipient_phone: str
    provider: str
    wa_message_id: str
    sent_at: datetime
    cost_inr: float = 0.0


class ReplyClassificationResult(BaseModel):
    """Structured AI output for WhatsApp reply classification."""

    classification: ReplyClassification
    confidence: float = Field(..., ge=0.0, le=1.0)
    reasoning: str
    suggested_action: Optional[str] = None


class WebhookProcessResult(BaseModel):
    """Summary of actions taken by the webhook processor."""

    event_type: str
    wa_message_id: Optional[str] = None
    status: Optional[str] = None
    lead_id: Optional[str] = None
    classification: Optional[ReplyClassification] = None
    confidence: Optional[float] = None
    stage_transition: Optional[str] = None
    tasks_created: int = 0
    suppressed: bool = False
    followups_cancelled: int = 0
    is_duplicate: bool = False


class WhatsAppSessionStatus(BaseModel):
    """Status model for user's WAHA session."""

    session_name: str
    status: str
    connected: bool
    phone_number: Optional[str] = None
    push_name: Optional[str] = None
    single_session_mode: bool = False
    daily_sent_count: int = 0
    daily_send_limit: int = 50
    provider: str = "waha"


class WhatsAppSessionQRResponse(BaseModel):
    """QR Code response for pairing WhatsApp session."""

    session_name: str
    qr_code: Optional[str] = None
    status: str
    single_session_mode: bool = False


class BatchDraftsRequest(BaseModel):
    """Request payload for bulk generating outreach drafts on a campaign."""

    limit: int = Field(default=25, ge=1, le=100)
    lead_ids: Optional[List[str]] = None
    custom_instructions: Optional[str] = Field(default=None, max_length=1000)
    only_qualified: bool = True


class BatchDraftsResponse(BaseModel):
    """202 response returned when bulk draft generation is accepted or nothing eligible."""

    campaign_id: str
    total_eligible_leads: int
    drafts_enqueued: int
    skipped_existing: int = 0
    skipped_unreachable: int = 0
    status: str
    message: str


class BatchApproveDraftsRequest(BaseModel):
    """Explicit human approval for selected pre-send messages in a campaign queue."""

    message_ids: List[str] = Field(..., min_length=1, max_length=100)


class BatchApproveDraftsResponse(BaseModel):
    """Result of explicit batch approval on outreach queue messages."""

    campaign_id: str
    approved_count: int
    skipped_count: int = 0
    approved_message_ids: List[str] = Field(default_factory=list)
    message: str


class SendApprovedBatchRequest(BaseModel):
    """Request payload to start anti-ban staggered dispatch for approved messages."""

    message_ids: Optional[List[str]] = Field(
        default=None,
        description="Optional subset of approved message IDs to dispatch. If omitted, sends all approved attempt-0 messages.",
    )
    ignore_quiet_hours: bool = Field(
        default=False,
        description="Override quiet hours safeguard when explicitly requested.",
    )
    min_delay_seconds: Optional[int] = Field(default=None, ge=0, le=120)
    max_delay_seconds: Optional[int] = Field(default=None, ge=0, le=180)


class SendApprovedBatchResponse(BaseModel):
    """202 response returned when staggered batch dispatch starts."""

    campaign_id: str
    queued_count: int
    daily_remaining: int
    quiet_hours_active: bool = False
    min_delay_seconds: int = 20
    max_delay_seconds: int = 45
    status: str
    message: str


class OutreachQueueItem(BaseModel):
    """Single campaign outreach message joined with lead reachability and scoring details."""

    message_id: str
    lead_id: str
    business_name: str
    category: Optional[str] = None
    phone: Optional[str] = None
    phone_type: str = "unknown"
    whatsapp_status: str = "unknown"
    fit_score: Optional[int] = None
    pipeline_stage: str = "discovered"
    pitch_angle: Optional[str] = None
    message_body: str
    status: MessageStatus
    error_message: Optional[str] = None
    followup_attempt: int = 0
    created_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None


class OutreachQueueDispatchState(BaseModel):
    """Live progress snapshot of staggered campaign dispatch."""

    running: bool = False
    total_queued: int = 0
    processed_count: int = 0
    sent_count: int = 0
    failed_count: int = 0
    skipped_count: int = 0
    current_lead_name: Optional[str] = None
    next_send_at: Optional[str] = None
    stop_reason: Optional[str] = None
    daily_sent_count: int = 0
    daily_send_limit: int = 50
    quiet_hours_active: bool = False


class OutreachQueueDraftJobState(BaseModel):
    """Live progress snapshot of bulk draft generation."""

    running: bool = False
    total_requested: int = 0
    generated_count: int = 0
    failed_count: int = 0
    last_error: Optional[str] = None


class OutreachQueueResponse(BaseModel):
    """Full campaign outreach queue view for reviewing, approving, and sending drafts."""

    campaign_id: str
    items: List[OutreachQueueItem] = Field(default_factory=list)
    summary: Dict[str, int] = Field(default_factory=dict)
    eligible_for_drafts_count: int = 0
    dispatch_state: OutreachQueueDispatchState
    draft_job_state: OutreachQueueDraftJobState


class InboxConversationItem(BaseModel):
    """Unified WhatsApp inbox conversation row grouped by lead."""

    lead_id: str
    campaign_id: str
    campaign_name: str
    business_name: str
    phone: Optional[str] = None
    whatsapp_status: str = "unknown"
    pipeline_stage: str = "discovered"
    fit_score: Optional[int] = None
    is_suppressed: bool = False
    suppression_reason: Optional[str] = None
    last_message_id: str
    last_message_body: str
    last_message_direction: MessageDirection
    last_message_status: MessageStatus
    last_message_at: Optional[datetime] = None
    reply_classification: Optional[ReplyClassification] = None
    needs_reply: bool = False
    has_active_draft: bool = False
    total_messages: int = 0


class WhatsAppInboxResponse(BaseModel):
    """Unified multi-campaign WhatsApp inbox payload with filter counts."""

    conversations: List[InboxConversationItem] = Field(default_factory=list)
    counts: Dict[str, int] = Field(default_factory=dict)


class SendDirectReplyRequest(BaseModel):
    """Human-authored direct reply sent inside an active conversation thread."""

    message_body: str = Field(..., min_length=1, max_length=2000)

    @field_validator("message_body")
    @classmethod
    def validate_reply_body(cls, value: str) -> str:
        clean = value.strip()
        if not clean:
            raise ValueError("Reply message cannot be empty")
        return clean





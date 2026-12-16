"""Unit & API tests for Phase 3: Bulk Draft Generation Queue & Anti-Ban Staggered Dispatch."""

from datetime import datetime, timezone
from typing import Any, Dict, List
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
import pytest

from backend.dependencies import get_current_user, get_owned_campaign
from backend.main import app
from backend.models.whatsapp import (
    BatchApproveDraftsRequest,
    BatchDraftsRequest,
    MessageStatus,
    SendApprovedBatchRequest,
)
from backend.services.message_generator import CampaignBudgetExceededError
from backend.services.outreach_queue import (
    OutreachQueueService,
    QueueConflictError,
    QueuePreconditionError,
    _DISPATCH_JOBS,
)

client = TestClient(app)

USER_ID = "11111111-1111-1111-1111-111111111111"
CAMPAIGN_ID = "44444444-4444-4444-4444-444444444444"


class _FakeQuery:
    def __init__(self, table_name: str, store: Dict[str, List[Dict[str, Any]]]) -> None:
        self._table = table_name
        self._store = store
        self._eq_filters: List[tuple[str, Any]] = []
        self._in_filters: List[tuple[str, List[Any]]] = []
        self._gte_filters: List[tuple[str, Any]] = []
        self._op = "select"
        self._payload: Any = None

    def select(self, *_args: Any, **_kwargs: Any) -> "_FakeQuery":
        self._op = "select"
        return self

    def update(self, payload: Dict[str, Any]) -> "_FakeQuery":
        self._op = "update"
        self._payload = payload
        return self

    def eq(self, col: str, val: Any) -> "_FakeQuery":
        self._eq_filters.append((col, val))
        return self

    def in_(self, col: str, vals: List[Any]) -> "_FakeQuery":
        self._in_filters.append((col, list(vals)))
        return self

    def gte(self, col: str, val: Any) -> "_FakeQuery":
        self._gte_filters.append((col, val))
        return self

    def _matches(self, row: Dict[str, Any]) -> bool:
        for col, val in self._eq_filters:
            if row.get(col) != val:
                return False
        for col, vals in self._in_filters:
            if row.get(col) not in vals:
                return False
        for col, val in self._gte_filters:
            row_val = row.get(col)
            if not row_val or str(row_val) < str(val):
                return False
        return True

    def execute(self) -> MagicMock:
        rows = self._store.setdefault(self._table, [])
        if self._op == "select":
            return MagicMock(data=[dict(r) for r in rows if self._matches(r)])
        if self._op == "update":
            updated = []
            for r in rows:
                if self._matches(r):
                    r.update(self._payload)
                    updated.append(dict(r))
            return MagicMock(data=updated)
        return MagicMock(data=[])


class _FakeDB:
    def __init__(self, initial: Dict[str, List[Dict[str, Any]]]) -> None:
        self.store = initial

    def table(self, name: str) -> _FakeQuery:
        return _FakeQuery(name, self.store)


def test_select_draft_candidates_filters_and_prioritizes():
    db = _FakeDB(
        {
            "campaigns": [{"id": CAMPAIGN_ID, "user_id": USER_ID, "status": "discovery_complete"}],
            "leads": [
                {
                    "id": "lead_qualified_top",
                    "campaign_id": CAMPAIGN_ID,
                    "business_name": "Top Smile Clinic",
                    "phone": "+919876543210",
                    "phone_type": "mobile",
                    "whatsapp_status": "verified",
                    "fit_score": 88,
                    "qualifies": True,
                    "pipeline_stage": "qualified",
                    "is_suppressed": False,
                },
                {
                    "id": "lead_unscored_mobile",
                    "campaign_id": CAMPAIGN_ID,
                    "business_name": "Fresh Gym",
                    "phone": "+919822011223",
                    "phone_type": "mobile",
                    "whatsapp_status": "unknown",
                    "fit_score": None,
                    "qualifies": False,
                    "pipeline_stage": "discovered",
                    "is_suppressed": False,
                },
                {
                    "id": "lead_landline",
                    "campaign_id": CAMPAIGN_ID,
                    "business_name": "City Landline Dental",
                    "phone": "+917122550011",
                    "phone_type": "fixed_line",
                    "whatsapp_status": "landline",
                    "fit_score": 70,
                    "qualifies": False,
                    "pipeline_stage": "discovered",
                    "is_suppressed": False,
                },
                {
                    "id": "lead_disqualified",
                    "campaign_id": CAMPAIGN_ID,
                    "business_name": "Poor Fit Co",
                    "phone": "+919811223344",
                    "phone_type": "mobile",
                    "whatsapp_status": "verified",
                    "fit_score": 25,
                    "qualifies": False,
                    "pipeline_stage": "discovered",
                    "is_suppressed": False,
                },
                {
                    "id": "lead_has_draft",
                    "campaign_id": CAMPAIGN_ID,
                    "business_name": "Already Drafted",
                    "phone": "+919833445566",
                    "phone_type": "mobile",
                    "whatsapp_status": "verified",
                    "fit_score": 80,
                    "qualifies": True,
                    "pipeline_stage": "qualified",
                    "is_suppressed": False,
                },
            ],
            "whatsapp_messages": [
                {
                    "id": "msg_existing",
                    "lead_id": "lead_has_draft",
                    "campaign_id": CAMPAIGN_ID,
                    "direction": "outbound",
                    "followup_attempt": 0,
                    "status": "draft",
                }
            ],
        }
    )

    service = OutreachQueueService(db_client=db)
    selection = service.select_draft_candidates(
        db.store["campaigns"][0],
        BatchDraftsRequest(limit=10),
    )
    assert selection["selected_lead_ids"] == ["lead_qualified_top", "lead_unscored_mobile"]
    assert selection["skipped_existing"] == 1
    assert selection["skipped_unreachable"] == 1


@pytest.mark.anyio
async def test_run_batch_draft_generation_stops_on_budget():
    db = _FakeDB({"campaigns": [], "leads": [], "whatsapp_messages": []})
    mock_gen = MagicMock()
    mock_gen.generate_draft = AsyncMock(
        side_effect=[
            MagicMock(),
            CampaignBudgetExceededError("Budget exhausted"),
            MagicMock(),
        ]
    )

    service = OutreachQueueService(db_client=db, message_generator=mock_gen)
    result = await service.run_batch_draft_generation(
        CAMPAIGN_ID,
        USER_ID,
        ["l1", "l2", "l3"],
        custom_instructions="Offer festive banners",
    )
    assert result["running"] is False
    assert result["generated_count"] >= 1
    assert result["failed_count"] >= 1
    assert "Budget exhausted" in (result["last_error"] or "")


def test_approve_messages_transitions_only_pre_send():
    db = _FakeDB(
        {
            "campaigns": [{"id": CAMPAIGN_ID, "user_id": USER_ID, "status": "discovery_complete"}],
            "whatsapp_messages": [
                {
                    "id": "m_draft",
                    "campaign_id": CAMPAIGN_ID,
                    "lead_id": "l1",
                    "message_body": "Hi team!\n\nReply STOP to opt out",
                    "status": "draft",
                },
                {
                    "id": "m_sent",
                    "campaign_id": CAMPAIGN_ID,
                    "lead_id": "l2",
                    "message_body": "Already sent!\n\nReply STOP to opt out",
                    "status": "sent",
                },
            ],
        }
    )
    service = OutreachQueueService(db_client=db)
    res = service.approve_messages(
        CAMPAIGN_ID,
        USER_ID,
        BatchApproveDraftsRequest(message_ids=["m_draft", "m_sent", "m_missing"]),
    )
    assert res.approved_count == 1
    assert res.skipped_count == 2
    assert res.approved_message_ids == ["m_draft"]
    assert db.store["whatsapp_messages"][0]["status"] == "approved"
    assert db.store["whatsapp_messages"][1]["status"] == "sent"


@pytest.mark.anyio
async def test_staggered_dispatch_delays_and_stops_when_campaign_paused():
    _DISPATCH_JOBS.pop(CAMPAIGN_ID, None)
    db = _FakeDB(
        {
            "campaigns": [
                {
                    "id": CAMPAIGN_ID,
                    "user_id": USER_ID,
                    "status": "discovery_complete",
                    "whatsapp_settings": {"quiet_hours_start": "21:00", "quiet_hours_end": "09:00"},
                }
            ],
            "leads": [
                {"id": "l1", "campaign_id": CAMPAIGN_ID, "business_name": "Alpha Salon"},
                {"id": "l2", "campaign_id": CAMPAIGN_ID, "business_name": "Beta Clinic"},
            ],
            "whatsapp_messages": [
                {"id": "m1", "campaign_id": CAMPAIGN_ID, "lead_id": "l1", "direction": "outbound", "followup_attempt": 0, "status": "approved"},
                {"id": "m2", "campaign_id": CAMPAIGN_ID, "lead_id": "l2", "direction": "outbound", "followup_attempt": 0, "status": "approved"},
            ],
        }
    )
    wa_mock = MagicMock()
    wa_mock.provider = "waha"
    wa_mock.get_session_status = AsyncMock(return_value={"connected": True})
    wa_mock.is_quiet_hours.return_value = False
    wa_mock.get_daily_send_count = AsyncMock(return_value=5)

    delays: List[float] = []

    async def fake_send_message(message_id: str, user_id: str, ignore_quiet_hours: bool = False):
        # Pause campaign immediately after first message sends
        if message_id == "m1":
            db.store["campaigns"][0]["status"] = "paused"
        return MagicMock()

    async def fake_sleep(sec: float) -> None:
        delays.append(sec)

    wa_mock.send_message = AsyncMock(side_effect=fake_send_message)
    service = OutreachQueueService(db_client=db, whatsapp_service=wa_mock, sleep_fn=fake_sleep)

    prep = await service.prepare_staggered_send(
        CAMPAIGN_ID,
        USER_ID,
        SendApprovedBatchRequest(min_delay_seconds=20, max_delay_seconds=45),
    )
    assert prep["approved_message_ids"] == ["m1", "m2"]

    summary = await service.run_staggered_dispatch(
        CAMPAIGN_ID,
        USER_ID,
        prep["approved_message_ids"],
        min_delay_seconds=20,
        max_delay_seconds=45,
    )
    assert summary["sent_count"] == 1
    assert summary["skipped_count"] == 1
    assert "paused" in (summary["stop_reason"] or "").lower()
    assert len(delays) == 1
    assert 20.0 <= delays[0] <= 45.0


@pytest.mark.anyio
async def test_prepare_staggered_send_blocks_quiet_hours_and_conflicts():
    _DISPATCH_JOBS[CAMPAIGN_ID] = {"running": True}
    db = _FakeDB({"campaigns": [{"id": CAMPAIGN_ID, "user_id": USER_ID, "status": "active"}]})
    service = OutreachQueueService(db_client=db)

    with pytest.raises(QueueConflictError):
        await service.prepare_staggered_send(CAMPAIGN_ID, USER_ID, SendApprovedBatchRequest())

    _DISPATCH_JOBS.pop(CAMPAIGN_ID, None)
    wa_mock = MagicMock()
    wa_mock.provider = "waha"
    wa_mock.get_session_status = AsyncMock(return_value={"connected": True})
    wa_mock.is_quiet_hours.return_value = True
    service_qh = OutreachQueueService(db_client=db, whatsapp_service=wa_mock)

    with pytest.raises(QueuePreconditionError) as exc_info:
        await service_qh.prepare_staggered_send(CAMPAIGN_ID, USER_ID, SendApprovedBatchRequest())
    assert exc_info.value.status_code == 422

    wa_offline = MagicMock()
    wa_offline.provider = "waha"
    wa_offline.get_session_status = AsyncMock(return_value={"connected": False})
    service_offline = OutreachQueueService(db_client=db, whatsapp_service=wa_offline)

    with pytest.raises(QueuePreconditionError) as exc_offline:
        await service_offline.prepare_staggered_send(CAMPAIGN_ID, USER_ID, SendApprovedBatchRequest())
    assert exc_offline.value.status_code == 400
    assert "offline" in str(exc_offline.value).lower()


def test_outreach_queue_endpoints_integration():
    app.dependency_overrides[get_current_user] = lambda: {"id": USER_ID, "email": "u@sf.ai"}
    app.dependency_overrides[get_owned_campaign] = lambda: {
        "id": CAMPAIGN_ID,
        "user_id": USER_ID,
        "status": "discovery_complete",
    }

    fake_queue = {
        "campaign_id": CAMPAIGN_ID,
        "items": [],
        "summary": {"draft": 1, "pending_approval": 0, "approved": 1, "queued": 0, "sent": 0, "failed": 0},
        "eligible_for_drafts_count": 2,
        "dispatch_state": {
            "running": False,
            "total_queued": 0,
            "processed_count": 0,
            "sent_count": 0,
            "failed_count": 0,
            "skipped_count": 0,
            "daily_sent_count": 1,
            "daily_send_limit": 50,
            "quiet_hours_active": False,
        },
        "draft_job_state": {
            "running": False,
            "total_requested": 0,
            "generated_count": 0,
            "failed_count": 0,
        },
    }

    with patch("backend.routers.campaigns.OutreachQueueService") as mock_svc_cls:
        svc = mock_svc_cls.return_value
        svc.select_draft_candidates.return_value = {
            "total_eligible_leads": 2,
            "selected_lead_ids": ["l1", "l2"],
            "skipped_existing": 0,
            "skipped_unreachable": 0,
        }
        svc.run_batch_draft_generation = AsyncMock()
        svc.get_outreach_queue = AsyncMock(return_value=fake_queue)
        svc.approve_messages.return_value = MagicMock(
            campaign_id=CAMPAIGN_ID,
            approved_count=1,
            skipped_count=0,
            approved_message_ids=["m1"],
            message="Approved 1 draft(s) for outreach dispatch",
        )
        svc.prepare_staggered_send = AsyncMock(
            return_value={
                "approved_message_ids": ["m1"],
                "daily_remaining": 49,
                "quiet_hours_active": False,
                "min_delay_seconds": 20,
                "max_delay_seconds": 45,
            }
        )
        svc.run_staggered_dispatch = AsyncMock()

        res_gen = client.post(f"/api/campaigns/{CAMPAIGN_ID}/generate-drafts", json={"limit": 25})
        assert res_gen.status_code == 202
        assert res_gen.json()["data"]["drafts_enqueued"] == 2

        res_q = client.get(f"/api/campaigns/{CAMPAIGN_ID}/outreach-queue")
        assert res_q.status_code == 200
        assert res_q.json()["data"]["eligible_for_drafts_count"] == 2

        res_app = client.post(
            f"/api/campaigns/{CAMPAIGN_ID}/outreach-queue/approve",
            json={"message_ids": ["m1"]},
        )
        assert res_app.status_code == 200
        assert res_app.json()["data"]["approved_count"] == 1

        res_send = client.post(f"/api/campaigns/{CAMPAIGN_ID}/send-approved", json={})
        assert res_send.status_code == 202
        assert res_send.json()["data"]["queued_count"] == 1

    app.dependency_overrides.clear()

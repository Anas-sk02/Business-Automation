"""Unit & API tests for Phase 4: Multi-Tenant SSE EventBus, Session Status Webhooks, and Unified Inbox."""

import asyncio
import json
from typing import Any, Dict, List
from unittest.mock import AsyncMock, MagicMock, patch
from fastapi.testclient import TestClient
import pytest

from backend.dependencies import get_current_user, get_owned_lead
from backend.main import app
from backend.services.events import EventBus, publish_user_event
from backend.services.webhook_processor import WebhookProcessorService

client = TestClient(app)


@pytest.fixture(autouse=True)
def _clean_dependency_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


class _FakeQuery:
    def __init__(self, table_name: str, store: Dict[str, List[Dict[str, Any]]]) -> None:
        self._table = table_name
        self._store = store
        self._eq: List[tuple[str, Any]] = []
        self._in: List[tuple[str, List[Any]]] = []
        self._order_col: str | None = None
        self._order_desc: bool = False
        self._limit: int | None = None
        self._op = "select"
        self._payload: Any = None

    def select(self, *_a: Any, **_kw: Any) -> "_FakeQuery":
        self._op = "select"
        return self

    def insert(self, payload: Dict[str, Any]) -> "_FakeQuery":
        self._op = "insert"
        self._payload = payload
        return self

    def update(self, payload: Dict[str, Any]) -> "_FakeQuery":
        self._op = "update"
        self._payload = payload
        return self

    def eq(self, col: str, val: Any) -> "_FakeQuery":
        self._eq.append((col, val))
        return self

    def in_(self, col: str, vals: List[Any]) -> "_FakeQuery":
        self._in.append((col, list(vals)))
        return self

    def gte(self, *_a: Any, **_kw: Any) -> "_FakeQuery":
        return self

    def order(self, col: str, desc: bool = False) -> "_FakeQuery":
        self._order_col = col
        self._order_desc = desc
        return self

    def limit(self, n: int) -> "_FakeQuery":
        self._limit = n
        return self

    def _matches(self, row: Dict[str, Any]) -> bool:
        for col, val in self._eq:
            if row.get(col) != val:
                return False
        for col, vals in self._in:
            if row.get(col) not in vals:
                return False
        return True

    def execute(self) -> MagicMock:
        rows = self._store.setdefault(self._table, [])
        if self._op == "insert":
            new_row = {"id": f"row_{len(rows) + 1}", **self._payload}
            rows.append(new_row)
            return MagicMock(data=[new_row])
        if self._op == "select":
            matched = [dict(r) for r in rows if self._matches(r)]
            if self._order_col:
                matched.sort(key=lambda r: str(r.get(self._order_col) or ""), reverse=self._order_desc)
            if self._limit is not None:
                matched = matched[: self._limit]
            return MagicMock(data=matched)
        return MagicMock(data=[])


class _FakeDB:
    def __init__(self, initial: Dict[str, List[Dict[str, Any]]]) -> None:
        self.store = initial

    def table(self, name: str) -> _FakeQuery:
        return _FakeQuery(name, self.store)


def test_event_bus_tenant_isolation_and_cleanup():
    bus = EventBus(max_queue_size=2)
    q_a = bus.subscribe("user_a")
    q_b = bus.subscribe("user_b")
    assert bus.subscriber_count("user_a") == 1
    assert bus.subscriber_count("user_b") == 1

    delivered = bus.publish("user_a", "whatsapp.message", {"lead_id": "lead_1"})
    assert delivered == 1
    assert q_a.qsize() == 1
    assert q_b.empty()

    # Overflow drops oldest without raising
    bus.publish("user_a", "whatsapp.ack", {"seq": 2})
    bus.publish("user_a", "notification.new", {"seq": 3})
    assert q_a.qsize() == 2
    first = q_a.get_nowait()
    assert first["type"] == "whatsapp.ack"

    bus.unsubscribe("user_a", q_a)
    bus.unsubscribe("user_b", q_b)
    assert bus.subscriber_count() == 0
    assert publish_user_event(None, "whatsapp.session", {}) == 0


def test_events_stream_requires_auth():
    res = client.get("/api/events/stream")
    assert res.status_code == 401


@pytest.mark.anyio
async def test_session_status_webhook_emits_user_event():
    db = _FakeDB(
        {
            "campaigns": [
                {"id": "c1", "user_id": "user-123"},
                {"id": "c2", "user_id": "other-user"},
            ],
            "profiles": [{"id": "user-123"}],
        }
    )
    proc = WebhookProcessorService(db_client=db)

    with patch("backend.services.webhook_processor.publish_user_event") as mock_pub:
        res = await proc.process_waha_webhook(
            {
                "event": "session.status",
                "session": "user_user_123",
                "payload": {
                    "status": "WORKING",
                    "me": {"id": "919876543210@c.us", "pushName": "Anas"},
                },
            }
        )

    assert res.event_type == "session.status"
    assert res.status == "WORKING"
    mock_pub.assert_called_once()
    call_args = mock_pub.call_args[0]
    assert call_args[0] == "user-123"
    assert call_args[1] == "whatsapp.session"
    assert call_args[2]["connected"] is True
    assert call_args[2]["push_name"] == "Anas"


def test_unified_whatsapp_inbox_filters_and_search():
    assert client.get("/api/whatsapp/inbox").status_code == 401

    app.dependency_overrides[get_current_user] = lambda: {"id": "user-1", "email": "u@sf.ai"}
    fake_db = _FakeDB(
        {
            "campaigns": [
                {"id": "c1", "user_id": "user-1", "name": "Nagpur Clinics"},
            ],
            "leads": [
                {
                    "id": "l1",
                    "campaign_id": "c1",
                    "business_name": "Smile Dental",
                    "phone": "+919876543210",
                    "whatsapp_status": "verified",
                    "pipeline_stage": "interested",
                    "fit_score": 88,
                    "is_suppressed": False,
                },
                {
                    "id": "l2",
                    "campaign_id": "c1",
                    "business_name": "Metro Studio",
                    "phone": "+919822011223",
                    "whatsapp_status": "verified",
                    "pipeline_stage": "qualified",
                    "fit_score": 74,
                    "is_suppressed": False,
                },
            ],
            "whatsapp_messages": [
                {
                    "id": "m1",
                    "lead_id": "l1",
                    "campaign_id": "c1",
                    "direction": "inbound",
                    "message_body": "Yes please send banner pricing",
                    "status": "read",
                    "reply_classification": "pricing_request",
                    "created_at": "2026-12-16T08:10:00Z",
                },
                {
                    "id": "m2",
                    "lead_id": "l2",
                    "campaign_id": "c1",
                    "direction": "outbound",
                    "message_body": "Draft pitch\n\nReply STOP to opt out",
                    "status": "draft",
                    "created_at": "2026-12-16T08:05:00Z",
                },
            ],
        }
    )

    with patch("backend.routers.whatsapp.get_supabase_client", return_value=fake_db):
        res_all = client.get("/api/whatsapp/inbox")
        assert res_all.status_code == 200
        payload = res_all.json()["data"]
        assert payload["counts"] == {"all": 2, "needs_reply": 1, "interested": 1, "drafts": 1}
        assert len(payload["conversations"]) == 2
        assert payload["conversations"][0]["lead_id"] == "l1"

        res_reply = client.get("/api/whatsapp/inbox?filter=needs_reply&search=Smile")
        assert res_reply.status_code == 200
        assert len(res_reply.json()["data"]["conversations"]) == 1
        assert res_reply.json()["data"]["conversations"][0]["business_name"] == "Smile Dental"

    app.dependency_overrides.clear()


def test_direct_reply_endpoint():
    app.dependency_overrides[get_current_user] = lambda: {"id": "user-1", "email": "u@sf.ai"}
    app.dependency_overrides[get_owned_lead] = lambda: {"id": "l1", "campaign_id": "c1"}

    fake_db = _FakeDB(
        {
            "campaigns": [{"id": "c1", "user_id": "user-1", "status": "active"}],
            "leads": [
                {
                    "id": "l1",
                    "campaign_id": "c1",
                    "business_name": "Smile Dental",
                    "phone": "+919876543210",
                    "is_suppressed": False,
                    "pipeline_stage": "replied",
                }
            ],
            "whatsapp_messages": [],
        }
    )

    with (
        patch("backend.routers.whatsapp.get_supabase_client", return_value=fake_db),
        patch(
            "backend.services.whatsapp.WhatsAppService._send_waha",
            new=AsyncMock(side_effect=["wa_msg_99", "wa_msg_100"]),
        ),
        patch("backend.services.whatsapp.publish_user_event") as mock_pub,
    ):
        res1 = client.post("/api/leads/l1/whatsapp/reply", json={"message_body": "Sharing samples right now!"})
        res2 = client.post("/api/leads/l1/whatsapp/reply", json={"message_body": "Also sent the pricing PDF."})

    assert res1.status_code == 200
    assert res1.json()["data"]["wa_message_id"] == "wa_msg_99"
    assert res1.json()["data"]["message"]["followup_attempt"] == 100
    assert res2.status_code == 200
    assert res2.json()["data"]["wa_message_id"] == "wa_msg_100"
    assert res2.json()["data"]["message"]["followup_attempt"] == 101
    assert mock_pub.call_count == 2
    assert mock_pub.call_args[0][1] == "whatsapp.message"

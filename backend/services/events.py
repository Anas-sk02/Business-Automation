"""In-process multi-tenant SSE EventBus for real-time SignalForge updates (Phase 4)."""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import logging
from typing import Any, Dict, Optional, Set

logger = logging.getLogger("signalforge.events")


class EventBus:
    """Tenant-isolated asyncio pub/sub hub mapping user_id -> active subscriber queues."""

    def __init__(self, max_queue_size: int = 200) -> None:
        self._max_queue_size = max_queue_size
        self._subscribers: Dict[str, Set[asyncio.Queue[Dict[str, Any]]]] = {}

    def subscribe(self, user_id: str) -> asyncio.Queue[Dict[str, Any]]:
        """Register a new subscriber queue strictly scoped to user_id."""
        uid = str(user_id or "").strip()
        if not uid:
            raise ValueError("user_id must be a non-empty string")
        queue: asyncio.Queue[Dict[str, Any]] = asyncio.Queue(maxsize=self._max_queue_size)
        self._subscribers.setdefault(uid, set()).add(queue)
        return queue

    def unsubscribe(self, user_id: str, queue: asyncio.Queue[Dict[str, Any]]) -> None:
        """Remove a closed subscriber queue and prune empty user buckets."""
        uid = str(user_id or "").strip()
        bucket = self._subscribers.get(uid)
        if not bucket:
            return
        bucket.discard(queue)
        if not bucket:
            self._subscribers.pop(uid, None)

    def subscriber_count(self, user_id: Optional[str] = None) -> int:
        if user_id is None:
            return sum(len(q_set) for q_set in self._subscribers.values())
        return len(self._subscribers.get(str(user_id), ()))

    def publish(self, user_id: str, event_type: str, data: Optional[Dict[str, Any]] = None) -> int:
        """Publish an event to every active queue owned by user_id."""
        uid = str(user_id or "").strip()
        if not uid:
            return 0
        bucket = self._subscribers.get(uid)
        if not bucket:
            return 0

        payload: Dict[str, Any] = {
            "type": event_type,
            "data": data or {},
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        delivered = 0
        for queue in list(bucket):
            if queue.full():
                try:
                    queue.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            try:
                queue.put_nowait(payload)
                delivered += 1
            except asyncio.QueueFull:
                logger.debug("Dropped SSE event for slow subscriber of user %s", uid)
        return delivered


event_bus = EventBus()


def publish_user_event(user_id: str | None, event_type: str, data: Dict[str, Any] | None = None) -> int:
    """Safely publish an SSE event to a single user's connected clients without raising."""
    if not user_id or str(user_id).strip() in ("", "None"):
        return 0
    try:
        return event_bus.publish(str(user_id), event_type, data or {})
    except Exception as exc:
        logger.debug("Non-blocking SSE publish notice (%s): %s", event_type, exc)
        return 0

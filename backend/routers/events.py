"""Server-Sent Events (SSE) router streaming tenant-isolated real-time events."""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any, AsyncGenerator, Dict

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse

from backend.dependencies import get_current_user
from backend.services.events import event_bus

logger = logging.getLogger("signalforge.events_router")

router = APIRouter()

KEEPALIVE_SECONDS = 25.0


def _format_sse_frame(event_name: str, payload: Dict[str, Any]) -> str:
    """Format an SSE frame adhering to standard event/data line protocol."""
    return f"event: {event_name}\ndata: {json.dumps(payload, default=str)}\n\n"


@router.get(
    "/events/stream",
    summary="Stream real-time tenant-scoped events over SSE",
    tags=["Events"],
)
async def stream_user_events(
    request: Request,
    user: Dict[str, Any] = Depends(get_current_user),
) -> StreamingResponse:
    """Open an authenticated SSE connection streaming live updates for the current user."""
    user_id = str(user["id"])
    queue = event_bus.subscribe(user_id)

    async def _event_generator() -> AsyncGenerator[str, None]:
        try:
            yield _format_sse_frame("connected", {"user_id": user_id})

            while True:
                if await request.is_disconnected():
                    break
                try:
                    event_msg = await asyncio.wait_for(queue.get(), timeout=KEEPALIVE_SECONDS)
                    event_name = str(event_msg.get("type") or "message")
                    yield _format_sse_frame(event_name, event_msg)
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            event_bus.unsubscribe(user_id, queue)

    return StreamingResponse(
        _event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

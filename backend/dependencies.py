import asyncio
import hashlib
import logging
import time
import uuid
import weakref
from typing import Optional, Dict, Any, Tuple
import httpx
from fastapi import Header, HTTPException, Depends

from backend.config import settings
from backend.database import supabase
from backend.services.analytics import AnalyticsService

logger = logging.getLogger("signalforge.auth")

_AUTH_CACHE_TTL_SECONDS = 15.0
_AUTH_CACHE_MAX_SIZE = 256
_auth_clients: "weakref.WeakKeyDictionary[asyncio.AbstractEventLoop, httpx.AsyncClient]" = weakref.WeakKeyDictionary()
_token_cache: Dict[str, Tuple[float, Dict[str, Any]]] = {}


def _get_auth_client() -> httpx.AsyncClient:
    """Return a per-event-loop persistent async HTTP client for Supabase GoTrue auth."""
    loop = asyncio.get_running_loop()
    client = _auth_clients.get(loop)
    if client is None or client.is_closed:
        client = httpx.AsyncClient(
            timeout=httpx.Timeout(connect=5.0, read=10.0, write=5.0, pool=5.0),
            limits=httpx.Limits(max_connections=32, max_keepalive_connections=16),
        )
        _auth_clients[loop] = client
    return client


async def get_current_user(authorization: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    """Validate Supabase JWT asynchronously without blocking the FastAPI event loop."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid Authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = authorization.split("Bearer ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=401,
            detail="Empty Bearer token provided",
            headers={"WWW-Authenticate": "Bearer"},
        )

    cache_key = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now_mono = time.monotonic()
    cached = _token_cache.get(cache_key)
    if cached and cached[0] > now_mono:
        return dict(cached[1])

    auth_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/user"
    headers = {
        "apikey": settings.SUPABASE_SERVICE_KEY,
        "Authorization": f"Bearer {token}",
    }

    try:
        client = _get_auth_client()
        response = await client.get(auth_url, headers=headers)
        if response.status_code != 200:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        payload = response.json()
        user_id = payload.get("id") if isinstance(payload, dict) else None
        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        user_data: Dict[str, Any] = {
            "id": str(user_id),
            "email": payload.get("email") or "",
            "metadata": payload.get("user_metadata") or {},
        }
        if len(_token_cache) >= _AUTH_CACHE_MAX_SIZE:
            _token_cache.clear()
        _token_cache[cache_key] = (now_mono + _AUTH_CACHE_TTL_SECONDS, user_data)
        return dict(user_data)
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning(f"JWT verification failed: {exc}")
        raise HTTPException(
            status_code=401,
            detail="Authentication failed or token expired",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


def _validate_uuid(val: str, entity_name: str) -> None:
    """Validate UUID format; raises 404 if invalid to prevent Postgres syntax errors."""
    try:
        uuid.UUID(str(val))
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=404,
            detail=f"{entity_name} with ID '{val}' not found",
        )


async def get_owned_campaign(
    id: str = "",
    campaign_id: str = "",
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Verify campaign exists and belongs to the authenticated user.
    
    Per decisions.md Section 3: If unowned or nonexistent, return 404 (not 403).
    """
    target_id = id or campaign_id
    if not target_id:
        raise HTTPException(
            status_code=404,
            detail="Campaign ID is required",
        )
    _validate_uuid(target_id, "Campaign")

    try:
        response = (
            supabase.table("campaigns")
            .select("*")
            .eq("id", target_id)
            .eq("user_id", user["id"])
            .execute()
        )
        if not response.data:
            raise HTTPException(
                status_code=404,
                detail=f"Campaign with ID '{target_id}' not found",
            )
        return response.data[0]
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error checking ownership for campaign {target_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=404,
            detail=f"Campaign with ID '{target_id}' not found",
        ) from exc


async def get_owned_lead(
    id: str = "",
    lead_id: str = "",
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Verify lead exists and belongs to a campaign owned by the authenticated user.
    
    Per decisions.md Section 3: If unowned or nonexistent, return 404 (not 403).
    """
    target_id = id or lead_id
    if not target_id:
        raise HTTPException(
            status_code=404,
            detail="Lead ID is required",
        )
    _validate_uuid(target_id, "Lead")

    try:
        response = (
            supabase.table("leads")
            .select("*, campaigns!inner(user_id)")
            .eq("id", target_id)
            .eq("campaigns.user_id", user["id"])
            .execute()
        )
        if not response.data:
            raise HTTPException(
                status_code=404,
                detail=f"Lead with ID '{target_id}' not found",
            )
        return response.data[0]
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error checking ownership for lead {target_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=404,
            detail=f"Lead with ID '{target_id}' not found",
        ) from exc


async def get_owned_task(
    id: str = "",
    task_id: str = "",
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Verify task exists and belongs to the authenticated user.

    Per decisions.md Section 3: If unowned or nonexistent, return 404 (not 403).
    """
    target_id = id or task_id
    if not target_id:
        raise HTTPException(
            status_code=404,
            detail="Task ID is required",
        )
    _validate_uuid(target_id, "Task")

    try:
        response = (
            supabase.table("tasks")
            .select("*")
            .eq("id", target_id)
            .eq("user_id", user["id"])
            .execute()
        )
        if not response.data:
            raise HTTPException(
                status_code=404,
                detail=f"Task with ID '{target_id}' not found",
            )
        return response.data[0]
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Error checking ownership for task {target_id}: {exc}", exc_info=True)
        raise HTTPException(
            status_code=404,
            detail=f"Task with ID '{target_id}' not found",
        ) from exc


def get_analytics_service() -> AnalyticsService:
    """Dependency helper to return an instance of AnalyticsService."""
    return AnalyticsService()


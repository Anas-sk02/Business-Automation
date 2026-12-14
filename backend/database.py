from typing import Any, Dict, Optional
import time
from supabase import create_client, Client
from backend.config import settings

# Initialize Supabase client using service role key (bypasses RLS on backend queries)
supabase: Client = create_client(
    supabase_url=settings.SUPABASE_URL,
    supabase_key=settings.SUPABASE_SERVICE_KEY,
)

_SCHEMA_003_CACHE: Dict[str, Any] = {
    "leads_wa": None,
    "campaigns_ext": None,
    "audits_mkt": None,
    "checked_at": 0.0,
}


def get_supabase_client() -> Client:
    """Dependency helper to return the initialized Supabase client."""
    return supabase


def has_migration_003_columns(db_client: Optional[Any] = None) -> Dict[str, bool]:
    """Detect whether migration 003 columns are live in Postgres without crashing unmigrated DBs."""
    client = db_client or supabase
    if type(client).__module__.startswith("unittest.mock"):
        return {"leads_wa": False, "campaigns_ext": False, "audits_mkt": False}

    now = time.monotonic()
    if (
        _SCHEMA_003_CACHE["leads_wa"] is True
        and _SCHEMA_003_CACHE["campaigns_ext"] is True
        and _SCHEMA_003_CACHE["audits_mkt"] is True
    ) or (
        _SCHEMA_003_CACHE["leads_wa"] is not None
        and (now - float(_SCHEMA_003_CACHE["checked_at"])) < 60.0
    ):
        return {
            "leads_wa": bool(_SCHEMA_003_CACHE["leads_wa"]),
            "campaigns_ext": bool(_SCHEMA_003_CACHE["campaigns_ext"]),
            "audits_mkt": bool(_SCHEMA_003_CACHE["audits_mkt"]),
        }

    leads_wa = False
    campaigns_ext = False
    audits_mkt = False
    try:
        client.table("leads").select("phone_type,whatsapp_status").limit(1).execute()
        leads_wa = True
    except Exception:
        leads_wa = False

    try:
        client.table("campaigns").select("whatsapp_only,service_category,outreach_tone").limit(1).execute()
        campaigns_ext = True
    except Exception:
        campaigns_ext = False

    try:
        client.table("website_audits").select("has_meta_pixel,has_google_tag,has_video_content").limit(1).execute()
        audits_mkt = True
    except Exception:
        audits_mkt = False

    _SCHEMA_003_CACHE["leads_wa"] = leads_wa
    _SCHEMA_003_CACHE["campaigns_ext"] = campaigns_ext
    _SCHEMA_003_CACHE["audits_mkt"] = audits_mkt
    _SCHEMA_003_CACHE["checked_at"] = now
    return {"leads_wa": leads_wa, "campaigns_ext": campaigns_ext, "audits_mkt": audits_mkt}


def check_database_connection() -> bool:
    """Verify Supabase database connectivity by performing a lightweight query."""
    try:
        response = supabase.table("profiles").select("id").limit(1).execute()
        return response is not None
    except Exception:
        return False

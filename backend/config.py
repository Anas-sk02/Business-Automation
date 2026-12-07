import os
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment and backend/.env."""

    # Supabase credentials (mandatory)
    SUPABASE_URL: str
    SUPABASE_SERVICE_KEY: str

    # Lead Discovery Provider (google_places or geoapify)
    DISCOVERY_PROVIDER: str = "geoapify"
    GOOGLE_PLACES_API_KEY: str = ""
    GEOAPIFY_API_KEY: str = ""
    GEOAPIFY_COST_PER_SEARCH_USD: float = 0.0

    # AI Provider
    AI_PROVIDER: str = "gemini"
    AI_API_KEY: str = ""
    AI_MODEL: str = "gemini-2.5-flash"

    # WhatsApp API (waha or twilio)
    WHATSAPP_PROVIDER: str = "waha"
    WAHA_BASE_URL: str = "http://127.0.0.1:3001"
    WAHA_API_KEY: str = ""
    WAHA_MULTI_SESSION: bool = False
    WEBHOOK_SECRET: str = ""
    WHATSAPP_ACCOUNT_SID: str = ""
    WHATSAPP_AUTH_TOKEN: str = ""
    WHATSAPP_FROM_NUMBER: str = ""

    # Safeguards and operational defaults
    DAILY_SEND_LIMIT: int = 50
    QUIET_HOURS_START: str = "21:00"
    QUIET_HOURS_END: str = "09:00"
    USD_TO_INR_RATE: float = 86.0
    GOOGLE_PLACES_COST_PER_SEARCH_USD: float = 0.035
    TWILIO_COST_PER_MESSAGE_USD: float = 0.08

    # Web & Server
    CORS_ORIGINS: str = "http://localhost:3000"
    ENVIRONMENT: str = "development"
    HOST: str = "127.0.0.1"
    PORT: int = 8000

    @field_validator("SUPABASE_URL")
    @classmethod
    def validate_supabase_url(cls, v: str) -> str:
        if not v.startswith(("http://", "https://")):
            raise ValueError("SUPABASE_URL must begin with http:// or https://")
        return v.rstrip("/")

    @field_validator("DAILY_SEND_LIMIT")
    @classmethod
    def validate_daily_send_limit(cls, v: int) -> int:
        if v < 1 or v > 1000:
            raise ValueError("DAILY_SEND_LIMIT must be between 1 and 1000")
        return v

    @field_validator("AI_PROVIDER")
    @classmethod
    def validate_ai_provider(cls, v: str) -> str:
        allowed = {"gemini", "claude"}
        if v.lower() not in allowed:
            raise ValueError(f"AI_PROVIDER must be one of {allowed}")
        return v.lower()

    @field_validator("DISCOVERY_PROVIDER")
    @classmethod
    def validate_discovery_provider(cls, v: str) -> str:
        allowed = {"geoapify", "google_places"}
        if v.lower() not in allowed:
            raise ValueError(f"DISCOVERY_PROVIDER must be one of {allowed}")
        return v.lower()

    @field_validator("WHATSAPP_PROVIDER")
    @classmethod
    def validate_whatsapp_provider(cls, v: str) -> str:
        allowed = {"waha", "twilio"}
        if v.lower() not in allowed:
            raise ValueError(f"WHATSAPP_PROVIDER must be one of {allowed}")
        return v.lower()

    @field_validator("WAHA_BASE_URL")
    @classmethod
    def validate_waha_base_url(cls, v: str) -> str:
        from urllib.parse import urlparse

        cleaned = (v or "").strip().rstrip("/")
        if not cleaned:
            return "http://127.0.0.1:3001"
        parsed = urlparse(cleaned)
        host = (parsed.hostname or "").lower()
        if host in {"0.0.0.0", "*"}:
            raise ValueError("WAHA_BASE_URL must not bind or target public wildcard hosts")
        if parsed.scheme == "http" and host not in {"127.0.0.1", "localhost", "::1", "waha"}:
            raise ValueError("Non-local WAHA_BASE_URL must use https://")
        return cleaned

    @field_validator("WAHA_API_KEY")
    @classmethod
    def validate_waha_api_key(cls, v: str) -> str:
        cleaned = (v or "").strip()
        weak_defaults = {
            "waha",
            "admin",
            "secret",
            "password",
            "changeme",
            "change_me_to_strong_random_key",
            "123456",
        }
        if cleaned.lower() in weak_defaults:
            raise ValueError("WAHA_API_KEY must not use a default or placeholder credential")
        return cleaned

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(__file__), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()


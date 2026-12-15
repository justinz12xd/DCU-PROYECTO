import os
from dataclasses import dataclass

LOCAL_ORIGIN = "http://localhost:5173"


def parse_origins(raw: str) -> tuple[str, ...]:
    origins = tuple(part.strip() for part in raw.split(",") if part.strip())
    if not origins:
        return (LOCAL_ORIGIN,)
    return origins


@dataclass(frozen=True)
class Settings:
    supabase_url: str
    supabase_service_role_key: str
    allowed_origins: tuple[str, ...]

    @property
    def configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_role_key)


def load_settings() -> Settings:
    return Settings(
        supabase_url=os.environ.get("SUPABASE_URL", "").strip().rstrip("/"),
        supabase_service_role_key=os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip(),
        allowed_origins=parse_origins(os.environ.get("ALLOWED_ORIGINS", LOCAL_ORIGIN)),
    )

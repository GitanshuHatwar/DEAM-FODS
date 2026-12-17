# Loads environment settings for Supabase, Gemini AI, CORS origins, and upload limits.
from typing import Optional

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str
    supabase_service_key: str = Field(
        validation_alias=AliasChoices("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_KEY")
    )
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    cors_origin: str = Field(
        default="http://localhost:5173,https://auto-fix-zeta.vercel.app",
        validation_alias=AliasChoices("CORS_ORIGINS", "CORS_ORIGIN"),
    )
    cors_origin_regex: Optional[str] = None
    max_image_bytes: int = 1048576  # 1 MB

    @property
    def cors_origins_list(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origin.split(",")
            if origin.strip()
        ]


settings = Settings()

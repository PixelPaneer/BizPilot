"""Settings, read from environment variables (or AI/.env). This is the only module that reads them."""

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    port: int = 8000
    # Where the Node backend is, for the calls the AI service makes back to it.
    node_api_url: str = "http://localhost:5000"
    # The secret both services use to sign and check service tokens. It must be the same value as
    # SERVICE_JWT_SECRET in the Node backend. Empty means "not set up yet": every protected route
    # then answers 503 instead of accepting anything.
    service_jwt_secret: str = ""
    # How long a service token lives. The contract says 60 seconds at most.
    service_token_ttl_seconds: int = 60
    node_timeout_seconds: float = 10.0

    # Gemini. Each model is its own setting so any can be changed without touching code; the exact
    # ids must be checked on Google's models page (they change). The text model does everything in
    # the customer flow: understanding the message and writing the reply.
    gemini_api_key: str = ""
    gemini_text_model: str = "gemini-3.5-flash-lite"
    gemini_timeout_seconds: float = 20.0
    # Speech to text for voice notes. It only produces text; the text model reads it afterwards.
    # A dedicated "gemini-3.5-transcribe" model is not offered to this project's key, so a general
    # Flash model (which accepts audio) does the listening. Check Google's models page before changing.
    gemini_transcribe_model: str = "gemini-3.5-flash-lite"
    # Reading a bill photo. Reading an image takes longer than a text answer, so it has its own limit.
    gemini_vision_model: str = "gemini-3.5-flash-lite"
    gemini_vision_timeout_seconds: float = 40.0
    # A bill photo larger than this is refused (Node enforces the same limit before forwarding).
    max_image_bytes: int = 10 * 1024 * 1024
    # A voice note larger than this is refused (Node enforces the same limit before forwarding).
    max_audio_bytes: int = 5 * 1024 * 1024
    # TESTING ONLY: also return the transcript in the draft, to tell a hearing mistake from a reading
    # mistake. It holds the owner's spoken words: never switch it on with real data, and remove it
    # before final delivery.
    debug_return_transcript: bool = False
    log_level: str = "info"

    @field_validator("service_jwt_secret")
    @classmethod
    def secret_must_be_long_enough(cls, value: str) -> str:
        value = value.strip()
        if value and len(value) < 32:
            raise ValueError("SERVICE_JWT_SECRET must be at least 32 characters long.")
        return value

    @field_validator("service_token_ttl_seconds")
    @classmethod
    def ttl_must_be_short(cls, value: int) -> int:
        if not 1 <= value <= 60:
            raise ValueError("SERVICE_TOKEN_TTL_SECONDS must be between 1 and 60.")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()

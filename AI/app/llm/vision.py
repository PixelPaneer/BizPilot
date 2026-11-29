"""Reading a bill photo: one thin wrapper around a Gemini model that accepts images."""

import asyncio
from typing import Any, Protocol

from google import genai
from google.genai import types
from pydantic import ValidationError

from app.config import Settings
from app.llm.base import LlmError, T
from app.llm.gemini import RETRY_DELAY_SECONDS, SDK_TIMEOUT_GRACE_SECONDS, TRANSIENT_STATUS_CODES
from app.shared.logging import log_event


class VisionReader(Protocol):
    async def read(self, *, system: str, image: bytes, mime_type: str, schema: type[T]) -> T:
        """Asks the model to read `image` into an answer that matches `schema`. Raises LlmError."""
        ...


class GeminiVision:
    """Same rules as GeminiClient: structured output, at most two attempts (invalid JSON, or Google
    says it is busy), and error text is never passed on (it could echo what the photo shows)."""

    def __init__(self, settings: Settings, sdk_client: Any | None = None):
        if sdk_client is None and not settings.gemini_api_key:
            raise LlmError("GEMINI_API_KEY is not set.")
        self._model = settings.gemini_vision_model
        self._timeout = settings.gemini_vision_timeout_seconds
        self._client = sdk_client or genai.Client(api_key=settings.gemini_api_key)

    async def read(self, *, system: str, image: bytes, mime_type: str, schema: type[T]) -> T:
        thinking_config = None
        if self._model.removeprefix("models/") == "gemini-3.6-flash":
            # Bill reading extracts fields from the image; use the model's lowest-latency setting.
            thinking_config = types.ThinkingConfig(thinking_level=types.ThinkingLevel.MINIMAL)
        config = types.GenerateContentConfig(
            system_instruction=system,
            response_mime_type="application/json",
            response_schema=schema,
            temperature=0.0,
            thinking_config=thinking_config,
            http_options=types.HttpOptions(timeout=int(self._timeout * 1000)),
        )
        contents = [types.Part.from_bytes(data=image, mime_type=mime_type)]

        try:
            # Both attempts and any retry delay share the same deadline.
            async with asyncio.timeout(self._timeout + SDK_TIMEOUT_GRACE_SECONDS):
                for attempt in (1, 2):
                    try:
                        response = await self._client.aio.models.generate_content(
                            model=self._model, contents=contents, config=config
                        )
                    except Exception as error:  # noqa: BLE001 - SDK and network errors
                        status = getattr(error, "code", None)
                        if attempt == 1 and status in TRANSIENT_STATUS_CODES:
                            await asyncio.sleep(RETRY_DELAY_SECONDS)
                            continue
                        log_event(
                            "bill_photo_model_failed",
                            attempt=attempt,
                            upstream_status=status if isinstance(status, int) else None,
                            error_type=type(error).__name__,
                        )
                        raise LlmError("The image model request failed.") from None

                    try:
                        return schema.model_validate_json(response.text or "")
                    except (ValidationError, ValueError, TypeError):
                        if attempt == 2:
                            log_event("bill_photo_model_failed", attempt=attempt, reason="invalid_response")
                            raise LlmError("The image model did not return a valid answer.") from None
        except TimeoutError:
            log_event("bill_photo_timeout", stage="model")
            raise LlmError("The image model took too long.") from None

        raise LlmError("The image model did not return a valid answer.")  # pragma: no cover

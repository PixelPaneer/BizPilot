import pytest
from pydantic import ValidationError

from app.config import Settings


def test_a_short_secret_is_rejected():
    with pytest.raises(ValidationError):
        Settings(service_jwt_secret="too-short", _env_file=None)


def test_an_empty_secret_means_not_set_up_yet():
    assert Settings(_env_file=None).service_jwt_secret == ""


def test_bill_photos_default_to_flash_lite_and_allow_an_override(monkeypatch):
    monkeypatch.delenv("GEMINI_VISION_MODEL", raising=False)
    assert Settings(_env_file=None).gemini_vision_model == "gemini-3.5-flash-lite"
    monkeypatch.setenv("GEMINI_VISION_MODEL", "gemini-3.6-flash")
    assert Settings(_env_file=None).gemini_vision_model == "gemini-3.6-flash"


@pytest.mark.parametrize("ttl", [0, 61, -5])
def test_the_token_lifetime_is_limited_to_a_minute(ttl):
    with pytest.raises(ValidationError):
        Settings(service_token_ttl_seconds=ttl, _env_file=None)

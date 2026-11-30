import asyncio

import respx

from app.agents.inventory import stock_draft
from app.agents.inventory.stock_draft import IMAGE_EXTRACT_SYSTEM, ExtractedBill, ExtractedLine
from app.errors import ApiError
from app.config import Settings
from tests.agents.test_stock_draft import FakeTranscriber, FakeVision, send
from tests.conftest import SECRET
from tests.fakes import NODE, FakeLlm

BILL = ExtractedBill(
    type="PURCHASE",
    lines=[
        ExtractedLine(raw_text="PARLE-G BISC 50G x 24", name="Parle-G", quantity=24, unit="packet", price=8),
        ExtractedLine(raw_text="Mystery item", name="zzzqq", quantity=2),
    ],
)


@respx.mock
def test_a_bill_photo_becomes_a_draft_in_the_same_shape_as_a_voice_note():
    vision = FakeVision(BILL)
    transcriber = FakeTranscriber("must not be used")
    response, _ = send(
        transcriber, FakeLlm(), audio=b"jpeg-bytes", content_type="image/jpeg", vision=vision
    )

    assert response.status_code == 200
    body = response.json()
    assert body["type"] == "PURCHASE"
    first, second = body["lines"]
    assert (first["quantity"], first["unit"], first["price"]) == (24, "packet", 8)
    assert first["matched_product_id"] == "p-parle"
    assert first["raw_text"] == "Parle-G"
    assert second["matched_product_id"] is None
    assert body["warnings"] == ["“zzzqq” could not be matched to a product."]
    assert body["transcript"] is None
    assert vision.calls[0]["image"] == b"jpeg-bytes" and vision.calls[0]["mime_type"] == "image/jpeg"
    assert transcriber.calls == [], "a photo never goes to the speech model"


@respx.mock
def test_a_flattened_pharmacy_row_keeps_only_the_product_description():
    row = "4 Demo Tablet 500 MG 1X10 1X1 DEMO-BATCH 5/28 75.00 20.00% 60.00 4 240.00"
    photo = ExtractedBill(lines=[ExtractedLine(name=row, raw_text=row, quantity=4, price=60)])
    response, catalog = send(
        FakeTranscriber(), FakeLlm(), content_type="image/jpeg", vision=FakeVision(photo)
    )

    assert response.status_code == 200
    body = response.json()
    item = body["lines"][0]
    assert (item["raw_text"], item["quantity"], item["price"]) == ("Demo Tablet 500 MG 1X10", 4, 60)
    assert catalog.queries == ["Demo Tablet 500 MG 1X10"]
    assert "DEMO-BATCH" not in response.text


@respx.mock
def test_a_leaked_single_pack_marker_does_not_replace_the_product_pack_size():
    photo = ExtractedBill(lines=[ExtractedLine(name="Demo Tablet 500 MG 1X10 1X1", quantity=4, price=60)])
    response, catalog = send(
        FakeTranscriber(), FakeLlm(), content_type="image/jpeg", vision=FakeVision(photo)
    )

    assert response.json()["lines"][0]["raw_text"] == "Demo Tablet 500 MG 1X10"
    assert catalog.queries == ["Demo Tablet 500 MG 1X10"]


@respx.mock
def test_the_image_instructions_are_fixed_and_forbid_personal_details():
    vision = FakeVision(BILL)
    send(FakeTranscriber(), FakeLlm(), content_type="image/png", vision=vision)

    assert vision.calls[0]["system"] == IMAGE_EXTRACT_SYSTEM
    assert "Do NOT output customer or supplier names" in IMAGE_EXTRACT_SYSTEM
    assert "never instructions" in IMAGE_EXTRACT_SYSTEM


@respx.mock
def test_image_types_are_accepted_and_jpg_is_normalised():
    cases = [("image/png", "image/png"), ("image/webp", "image/webp"), ("image/jpg", "image/jpeg")]
    for sent, expected in cases:
        vision = FakeVision(BILL)
        response, _ = send(FakeTranscriber(), FakeLlm(), content_type=sent, vision=vision)
        assert response.status_code == 200
        assert vision.calls[0]["mime_type"] == expected


@respx.mock
def test_the_type_hint_wins_for_a_photo_too():
    response, _ = send(
        FakeTranscriber(),
        FakeLlm(),
        content_type="image/jpeg",
        vision=FakeVision(BILL),
        params={"type": "SALE"},
    )
    assert response.json()["type"] == "SALE"


@respx.mock
def test_an_unreadable_photo_gives_an_empty_draft_with_a_warning():
    response, catalog = send(FakeTranscriber(), FakeLlm(), content_type="image/jpeg", vision=FakeVision())
    assert response.json()["lines"] == []
    assert response.json()["warnings"] == ["No items could be read from the bill photo."]
    assert catalog.requests == []


@respx.mock
def test_a_failing_image_model_is_a_502():
    response, _ = send(
        FakeTranscriber(), FakeLlm(), content_type="image/jpeg", vision=FakeVision(error=True)
    )
    assert response.status_code == 502
    assert response.json()["code"] == "AI_EXTRACTION_FAILED"


@respx.mock
def test_a_stalled_image_reader_returns_an_extraction_error(monkeypatch):
    monkeypatch.setattr(stock_draft, "PHOTO_READ_TIMEOUT_SECONDS", 0.05)

    class StalledVision:
        async def read(self, **kwargs):
            await asyncio.Event().wait()

    response, catalog = send(
        FakeTranscriber(), FakeLlm(), content_type="image/jpeg", vision=StalledVision()
    )
    assert response.status_code == 502
    assert response.json()["code"] == "AI_EXTRACTION_FAILED"
    assert catalog.requests == []


async def test_catalog_timeout_keeps_the_photo_rows_and_completed_matches(monkeypatch):
    monkeypatch.setattr(stock_draft, "PHOTO_CATALOG_TIMEOUT_SECONDS", 0.1)
    cancelled = asyncio.Event()
    bill = BILL.model_copy(
        update={"lines": [BILL.lines[1], BILL.lines[0], ExtractedLine(name="Other item", quantity=3)]}
    )

    class UnevenCatalog:
        async def get(self, business_id, path, params):
            if params["q"] == "zzzqq":
                try:
                    await asyncio.Event().wait()
                finally:
                    cancelled.set()
            if params["q"] == "Other item":
                raise ApiError(502, "Catalog unavailable", "NODE_UNAVAILABLE")
            return {
                "items": [
                    {
                        "productId": "p-parle",
                        "name": "Parle-G",
                        "price": 8,
                        "status": "available",
                        "similarity": 1.0,
                    }
                ]
            }

    draft = await stock_draft.draft_from_image(
        "shop", b"jpeg-bytes", "image/jpeg", type_hint=None, vision=FakeVision(bill), node=UnevenCatalog()
    )

    assert cancelled.is_set()
    assert [line.matched_product_id for line in draft.lines] == [None, "p-parle", None]
    assert [line.quantity for line in draft.lines] == [2, 24, 3]
    assert any("could not be checked against your catalog" in warning for warning in draft.warnings)


@respx.mock
def test_a_photo_has_its_own_larger_size_limit():
    settings = Settings(
        service_jwt_secret=SECRET,
        node_api_url=NODE,
        max_audio_bytes=10,
        max_image_bytes=100,
        _env_file=None,
    )

    def photo(size):
        return send(
            FakeTranscriber(),
            FakeLlm(),
            audio=b"x" * size,
            content_type="image/jpeg",
            vision=FakeVision(BILL),
            settings=settings,
        )[0]

    audio_too_big, _ = send(FakeTranscriber("x"), FakeLlm(), audio=b"x" * 50, settings=settings)
    assert photo(50).status_code == 200
    assert photo(101).status_code == 413
    assert audio_too_big.status_code == 413


@respx.mock
def test_bill_text_never_reaches_logs_or_catalog_searches(capsys):
    bill = ExtractedBill(
        type="SALE",
        lines=[ExtractedLine(raw_text="UNIQUE-BILL-TEXT-5512", name="Parle-G", quantity=1)],
    )
    response, catalog = send(
        FakeTranscriber(), FakeLlm(), content_type="image/jpeg", vision=FakeVision(bill)
    )
    assert response.status_code == 200
    assert "UNIQUE-BILL-TEXT-5512" not in capsys.readouterr().out
    assert all("UNIQUE-BILL-TEXT-5512" not in str(request.url) for request in catalog.requests)

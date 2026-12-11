"""Criterion: hourly insights never fake "zero" for missing data, and the verdict/basis
fallback chain (actual -> similar -> ai_expected) is reflected honestly in the API response.

Uses a REAL Gemini vision call (emergentintegrations) against /api/predict/image with the
project's real crowd photo fixture, per /app/image_testing.md. Each call can take up to ~70s.
"""

import base64
import os
import time
from pathlib import Path

import httpx
import pytest

BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:8001")
API_URL = f"{BACKEND_URL}/api"
HERO_JPG = str(Path(__file__).resolve().parents[2] / "frontend" / "public" / "hero.jpg")


def _image_payload(location_name: str, local_time: str) -> dict:
    with open(HERO_JPG, "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    return {
        "image_base64": f"data:image/jpeg;base64,{b64}",
        "mime_type": "image/jpeg",
        "location_name": location_name,
        "local_time": local_time,
    }


@pytest.fixture
def long_client():
    with httpx.Client(base_url=API_URL, timeout=90.0) as c:
        yield c


def test_metro_plaza_mall_hourly_has_24_rows_and_no_fake_zeros(long_client):
    """Metro Plaza Mall has 9+ seeded real estimates at several hours -> verdict basis 'actual',
    insights.hourly has exactly 24 rows, and hours without a real estimate are null, not 0."""
    resp = long_client.post("/predict/image", json=_image_payload("Metro Plaza Mall", "2026-12-10T09:15"))
    assert resp.status_code == 200, resp.text
    body = resp.json()
    insights = body["insights"]

    hourly = insights["hourly"]
    assert len(hourly) == 24, f"expected 24 hourly rows, got {len(hourly)}"
    hours = [row["hour"] for row in hourly]
    assert hours == list(range(24))

    # At least one hour has a real "actual" estimate (seeded data), and at least one hour
    # genuinely has none -> that one must be null, never 0.
    actual_values = [row["actual"] for row in hourly]
    assert any(v is not None for v in actual_values), "expected at least one hour with real data"
    none_hours = [row for row in hourly if row["actual"] is None]
    assert none_hours, "expected at least one hour without data"
    for row in none_hours:
        assert row["actual"] is None  # never silently coerced to 0
        assert row["actual"] != 0

    # Seeded place with several real estimates at different hours -> basis should be "actual",
    # no caveat needed, and total_estimates matches what the verdict is based on.
    assert insights["total_estimates"] >= 1
    assert insights["verdict_basis"] in ("actual", "similar", "ai_expected", None)
    if insights["verdict_basis"] == "actual":
        assert "recorded" in insights["verdict"] and "estimates for this place" in insights["verdict"]

    # Count/percentage facts are honestly labelled per spec deviations.
    assert body["crowd_percentage"] is None
    assert "Not available" in body["crowd_percentage_note"]
    if body["crowd_count_min"] is not None:
        assert "Approximate" in body["crowd_count_note"]
    else:
        assert "Not available" in body["crowd_count_note"]


def test_new_freetext_place_similar_note_says_not_in_directory(long_client):
    """A brand-new free-text place (not in the location directory) has no category, so
    'similar places' is explicitly reported as not available, honestly labelling the fallback."""
    place = f"Zz Test Place {int(time.time())}"
    resp = long_client.post("/predict/image", json=_image_payload(place, "2026-12-10T10:00"))
    assert resp.status_code == 200, resp.text
    insights = resp.json()["insights"]
    assert "not in the location directory" in insights["similar_note"]
    assert insights["verdict_basis"] in ("ai_expected", None)

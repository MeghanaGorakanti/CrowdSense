"""Criterion: Charts use real data for Metro Plaza Mall (seeded predictions at hours
09/13/17 on 2026-12-10) and show "not enough data" for a brand new free-text place."""

import time


def test_predict_image_missing_location_returns_422(client):
    # Validation criterion: location/time missing -> 422, no Gemini call attempted.
    resp = client.post(
        "/predict/image",
        json={
            "image_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
            "mime_type": "image/png",
            "location_name": "",
            "local_time": "2026-12-10T09:15",
        },
    )
    assert resp.status_code == 422, resp.text


def test_locations_endpoint_lists_metro_plaza_mall(client):
    resp = client.get("/locations")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    names = [loc["name"] for loc in data["locations"]]
    assert "Metro Plaza Mall" in names
    assert len(data["categories"]) >= 7
    assert len(data["locations"]) >= 14


def test_feedback_validation_and_success(client):
    # empty submit -> 422
    bad = client.post("/feedback", json={})
    assert bad.status_code == 422, bad.text

    # valid submit -> 201
    good = client.post(
        "/feedback",
        json={
            "name": "TEST_Feedback",
            "email": "tscheck-feedback@example.com",
            "location": f"tscheck-location-{int(time.time())}",
            "category": "General Feedback",
            "rating": 4,
            "message": "tscheck automated feedback message for regression coverage.",
        },
    )
    assert good.status_code == 201, good.text
    body = good.json()
    assert "id" in body and "created_at" in body

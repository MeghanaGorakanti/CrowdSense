"""Camera-based crowd prediction — real AI image analysis via Gemini vision.

No fake results: a missing Gemini key → 503 "not yet configured"; an analysis or parsing failure → 502.
Hourly charts combine three clearly separated series. Missing hours are None (no data), never zero:
  * actual   — real stored estimates for THIS place
  * similar  — real stored estimates for other places of the same directory category
  * expected — the AI's expected typical pattern for this kind of place (labelled "not observed")
"""

import base64
import binascii
import json
import logging
import os
import re

from fastapi import APIRouter, HTTPException, Request
from google import genai
from google.genai import types

from lib.db import db
from lib.session import get_current_user
from models.app_models import (
    HourlyPoint,
    LevelCount,
    LocationInsights,
    PredictIn,
    PredictOut,
    new_id,
    utcnow,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/predict", tags=["predict"])

LEVELS = ("Low", "Medium", "High", "Very High")
LEVEL_SCORE = {lvl: i + 1 for i, lvl in enumerate(LEVELS)}
MAX_BYTES = 6 * 1024 * 1024
MODEL_PROVIDER, MODEL_NAME = "google", "gemini-3.8-flash"

DISCLAIMER = (
    "AI-based visual estimate from a single photo — not a trained crowd-counting model. "
    "The people range is approximate and only counts people visible in the photo."
)
COUNT_NOTE_RANGE = "Approximate — people visible in this photo, estimated by AI. Not an exact count."
COUNT_NOTE_NONE = "Not available — the AI could not give a reliable range of visible people for this photo."
PERCENT_NOTE = (
    "Not available — there is no reliable capacity data for this place, so no crowd percentage is shown."
)
NOT_CONFIGURED = (
    "Image-based prediction is not yet configured on this server. "
    "No estimate can be generated right now — please try again later."
)

SYSTEM_MESSAGE = (
    "You analyse photos of public places for crowd density for the CrowdSense project. "
    "Respond ONLY with compact JSON — no markdown fences, no extra text — with exactly these keys: "
    '"crowd_level": one of "Low", "Medium", "High", "Very High"; '
    '"scene": a short description of the place and time of day (max 120 characters); '
    '"summary": 2-3 honest sentences on how crowded the scene appears, including your uncertainty; '
    '"people_min" and "people_max": integers giving a rough range of people VISIBLE in the photo '
    "(use null for both if you cannot judge); "
    '"expected_hourly": an array of exactly 24 entries for hours 00..23, each 1 (Low), 2 (Medium), '
    "3 (High), 4 (Very High), or null when such a place is typically CLOSED or not visited at that hour "
    "(for example most malls, offices, restaurants and tourist sites overnight) — never use 1 for a closed "
    "hour. This is your expectation of the TYPICAL daily pattern for this kind of place, based on the place "
    "name and what the photo shows. "
    "Judge crowd_level from visible people density, queueing and how much free space remains. "
    "If the image does not show a place where crowd density can be judged (for example an empty "
    "room, a document or a portrait), set crowd_level to \"Low\", people_min/people_max to null, and "
    "say clearly in the summary that the image is not suitable for crowd analysis."
)


def score_to_level(score: float) -> str:
    return LEVELS[min(3, max(0, int(score + 0.5) - 1))]


def _clean_base64(image_base64: str) -> str:
    if image_base64.startswith("data:"):
        _, _, rest = image_base64.partition(",")
        return rest
    return image_base64


def _parse_range(parsed: dict) -> tuple[int | None, int | None]:
    lo, hi = parsed.get("people_min"), parsed.get("people_max")
    if isinstance(lo, bool) or isinstance(hi, bool):
        return None, None
    if not isinstance(lo, (int, float)) or not isinstance(hi, (int, float)):
        return None, None
    lo, hi = int(lo), int(hi)
    if lo < 0 or hi < lo or hi > 100000:
        return None, None
    return lo, hi


def _parse_expected(parsed: dict) -> list[int | None] | None:
    values = parsed.get("expected_hourly")
    if not isinstance(values, list) or len(values) != 24:
        return None
    out: list[int | None] = []
    for value in values:
        if value is None:
            out.append(None)
        elif (
            isinstance(value, (int, float))
            and not isinstance(value, bool)
            and 1 <= int(value) <= 4
        ):
            out.append(int(value))
        else:
            return None
    return out if any(value is not None for value in out) else None


@router.post("/image", response_model=PredictOut)
async def predict_image(payload: PredictIn, request: Request) -> PredictOut:
    api_key = os.environ.get("GEMINI_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=503, detail=NOT_CONFIGURED)

    try:
        raw = base64.b64decode(_clean_base64(payload.image_base64), validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(
            status_code=422,
            detail="The image could not be read. Please capture or upload a valid photo.",
        )

    if len(raw) < 1024:
        raise HTTPException(status_code=422, detail="The image is too small or empty to analyse.")
    if len(raw) > MAX_BYTES:
        raise HTTPException(
            status_code=422,
            detail="The image is too large. Please use an image under 6 MB.",
        )

    image_mime = "image/jpeg"
    if raw.startswith(b"\x89PNG"):
        image_mime = "image/png"
    elif raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        image_mime = "image/webp"

    location_name = payload.location_name.strip()
    local_date, _, clock = payload.local_time.partition("T")
    try:
        hh, mm = (int(part) for part in clock.split(":"))
    except ValueError:
        raise HTTPException(status_code=422, detail="Choose a valid date and time.")
    if hh > 23 or mm > 59:
        raise HTTPException(status_code=422, detail="Choose a valid date and time.")

    location_doc = None
    if payload.location_id:
        location_doc = await db.locations.find_one({"id": payload.location_id})
    if location_doc is None:
        location_doc = await db.locations.find_one(
            {"name": {"$regex": f"^{re.escape(location_name)}$", "$options": "i"}}
        )

    location_key = location_doc["id"] if location_doc else location_name.lower()
    category_id = location_doc["category_id"] if location_doc else None

    try:
        client = genai.Client(api_key=api_key)
        response = await client.aio.models.generate_content(
            model=MODEL_NAME,
            contents=[
                (
                    f"Place name: {location_name}. Photo taken at local time {clock}. "
                    "Analyse this photo for crowd density. Reply with JSON only."
                ),
                types.Part.from_bytes(data=raw, mime_type=image_mime),
            ],
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_MESSAGE,
                response_mime_type="application/json",
                temperature=0.2,
            ),
        )
        reply = response.text or ""
    except Exception:
        logger.exception("Gemini crowd image analysis failed")
        raise HTTPException(
            status_code=502,
            detail="The image analysis did not complete. Please try again with a different photo.",
        )

    try:
        parsed = json.loads(reply)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", reply, re.S)
        if not match:
            parsed = {}
        else:
            try:
                parsed = json.loads(match.group(0))
            except json.JSONDecodeError:
                parsed = {}

    level = parsed.get("crowd_level")
    scene = str(parsed.get("scene", "")).strip()
    summary = str(parsed.get("summary", "")).strip()
    if level not in LEVELS or not summary:
        raise HTTPException(
            status_code=502,
            detail="The image analysis returned an unreadable result. Please try again with a different photo.",
        )

    people_min, people_max = _parse_range(parsed)
    expected = _parse_expected(parsed)

    user = await get_current_user(request)
    record = {
        "id": new_id(),
        "crowd_level": level,
        "scene": scene,
        "summary": summary,
        "people_min": people_min,
        "people_max": people_max,
        "expected_hourly": expected,
        "user_id": user["id"] if user else None,
        "model": f"{MODEL_PROVIDER}:{MODEL_NAME}",
        "location_key": location_key,
        "location_name": location_name,
        "category_id": category_id,
        "local_time": payload.local_time,
        "local_date": local_date,
        "local_hour": hh,
        "local_minute": mm,
        "created_at": utcnow(),
    }
    await db.predictions.insert_one(record)

    return PredictOut(
        id=record["id"],
        crowd_level=level,
        scene=scene,
        summary=summary,
        disclaimer=DISCLAIMER,
        source=f"{MODEL_PROVIDER}-vision",
        analyzed_at=record["created_at"],
        location_name=location_name,
        local_time=payload.local_time,
        crowd_count_min=people_min,
        crowd_count_max=people_max,
        crowd_count_note=COUNT_NOTE_RANGE if people_min is not None else COUNT_NOTE_NONE,
        crowd_percentage=None,
        crowd_percentage_note=PERCENT_NOTE,
        insights=await build_insights(location_key, category_id, expected),
    )


def _hour_averages(docs: list[dict]) -> dict[int, tuple[float, int]]:
    by_hour: dict[int, list[int]] = {}
    for doc in docs:
        by_hour.setdefault(doc["local_hour"], []).append(LEVEL_SCORE[doc["crowd_level"]])
    return {
        hour: (round(sum(scores) / len(scores), 2), len(scores))
        for hour, scores in by_hour.items()
    }


def _quiet_busy(values: dict[int, float]) -> tuple[int, int] | None:
    """Quietest and busiest hour among hours WITH data; None when <2 hours or all equal."""
    if len(values) < 2 or len(set(values.values())) < 2:
        return None
    quiet = min(values, key=lambda hour: (values[hour], hour))
    busy = max(values, key=lambda hour: (values[hour], -hour))
    return quiet, busy


async def build_insights(
    location_key: str, category_id: str | None, expected: list[int | None] | None
) -> LocationInsights:
    projection = {"_id": 0, "crowd_level": 1, "local_hour": 1, "location_key": 1}
    own = await db.predictions.find({"location_key": location_key}, projection).to_list(5000)

    similar: list[dict] = []
    category_name = None
    similar_place_ids: list[str] = []
    if category_id:
        cat = await db.location_categories.find_one({"id": category_id})
        category_name = cat["name"] if cat else None
        similar_place_ids = [
            loc["id"]
            for loc in await db.locations.find(
                {"category_id": category_id, "id": {"$ne": location_key}},
                {"_id": 0, "id": 1},
            ).to_list(500)
        ]
        if similar_place_ids:
            similar = await db.predictions.find(
                {"location_key": {"$in": similar_place_ids}}, projection
            ).to_list(5000)

    own_avg = _hour_averages(own)
    sim_avg = _hour_averages(similar)
    hourly = [
        HourlyPoint(
            hour=hour,
            actual=own_avg[hour][0] if hour in own_avg else None,
            actual_count=own_avg[hour][1] if hour in own_avg else 0,
            similar=sim_avg[hour][0] if hour in sim_avg else None,
            similar_count=sim_avg[hour][1] if hour in sim_avg else 0,
            expected=float(expected[hour]) if expected and expected[hour] is not None else None,
        )
        for hour in range(24)
    ]

    counts = {level: 0 for level in LEVELS}
    for doc in own:
        counts[doc["crowd_level"]] += 1
    distribution = [
        LevelCount(crowd_level=level, count=count)
        for level, count in counts.items()
    ]

    # Verdict: prefer this place's real data, then similar places' real data, then the AI expectation.
    candidates = [
        (
            "actual",
            {hour: value for hour, (value, _) in own_avg.items()},
            f"your {len(own)} recorded {'estimate' if len(own) == 1 else 'estimates'} for this place",
        ),
        (
            "similar",
            {hour: value for hour, (value, _) in sim_avg.items()},
            f"{len(similar)} real estimates from similar places ({category_name or 'same category'})",
        ),
        (
            "ai_expected",
            {
                hour: float(value)
                for hour, value in enumerate(expected or [])
                if value is not None
            },
            "the AI's expected typical pattern for this kind of place (not observed data)",
        ),
    ]

    quiet_hour = busy_hour = basis = None
    verdict = (
        "Not enough data yet to tell the quietest and busiest hours — no source has different crowd "
        "levels at two or more hours."
    )
    for name, values, label in candidates:
        found = _quiet_busy(values)
        if found:
            quiet_hour, busy_hour = found
            basis = name
            verdict = (
                f"Quietest around {quiet_hour:02d}:00, busiest around {busy_hour:02d}:00 — based on {label}."
            )
            break

    if not category_id:
        similar_note = (
            "Not available — this place is not in the location directory, so no similar places are known."
        )
    elif not similar:
        similar_note = (
            f"No real estimates recorded yet for other {category_name or 'similar places'}."
        )
    else:
        places = len({doc["location_key"] for doc in similar})
        similar_note = (
            f"{len(similar)} real estimates from {places} other "
            f"{'place' if places == 1 else 'places'} in {category_name or 'the same category'}."
        )

    expected_note = (
        "AI expectation of a typical day for this kind of place — not observed data. Gaps mean the AI expects it to be closed."
        if expected
        else "Not available — the AI did not return a usable daily pattern for this photo."
    )

    return LocationInsights(
        total_estimates=len(own),
        similar_estimates=len(similar),
        similar_places=len({doc["location_key"] for doc in similar}),
        category_name=category_name,
        hourly=hourly,
        distribution=distribution,
        quiet_hour=quiet_hour,
        busy_hour=busy_hour,
        verdict_basis=basis,
        verdict=verdict,
        similar_note=similar_note,
        expected_note=expected_note,
    )

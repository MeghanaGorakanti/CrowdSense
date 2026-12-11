"""Pydantic v2 request/response models — each has a hand-written TS mirror in frontend/src/lib/types.ts."""

import uuid
from datetime import datetime, timezone
from typing import List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


# ---------- auth ----------

class RegisterIn(BaseModel):
    display_name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthUser(BaseModel):
    id: str
    email: str
    display_name: str


class MeOut(BaseModel):
    user: Optional[AuthUser] = None


class ProfileUpdateIn(BaseModel):
    display_name: str = Field(min_length=1, max_length=80)


# ---------- locations ----------

class CategoryOut(BaseModel):
    id: str
    name: str
    slug: str


class LocationOut(BaseModel):
    id: str
    name: str
    city: str
    address: str
    category_id: str


class LocationsOut(BaseModel):
    categories: List[CategoryOut]
    locations: List[LocationOut]


# ---------- feedback ----------

FeedbackCategoryValue = Literal[
    "Prediction Accuracy", "Website Issue", "Camera Issue", "General Feedback"
]


class FeedbackIn(BaseModel):
    name: Optional[str] = Field(default=None, max_length=80)
    email: Optional[EmailStr] = None
    location: str = Field(min_length=1, max_length=160)
    category: FeedbackCategoryValue
    rating: int = Field(ge=1, le=5)
    message: str = Field(min_length=1, max_length=3000)


class FeedbackOut(BaseModel):
    id: str
    created_at: datetime


# ---------- camera prediction ----------

class PredictIn(BaseModel):
    image_base64: str = Field(min_length=50)
    mime_type: Literal["image/jpeg", "image/png", "image/webp"] = "image/jpeg"
    location_name: str = Field(min_length=1, max_length=160)
    location_id: Optional[str] = Field(default=None, max_length=120)
    # The user's local wall-clock date/time of the photo, "YYYY-MM-DDTHH:MM".
    local_time: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$")


CrowdLevel = Literal["Low", "Medium", "High", "Very High"]


class HourlyPoint(BaseModel):
    """One hour of the day (0-23). A None value means NO DATA for that series — never zero."""
    hour: int
    actual: Optional[float] = None          # avg score (1-4) of real estimates at THIS place
    actual_count: int = 0
    similar: Optional[float] = None         # avg score of real estimates at places of the same category
    similar_count: int = 0
    expected: Optional[float] = None        # AI-expected typical level for this kind of place (not observed)


class LevelCount(BaseModel):
    crowd_level: CrowdLevel
    count: int


VerdictBasis = Literal["actual", "similar", "ai_expected"]


class LocationInsights(BaseModel):
    total_estimates: int
    similar_estimates: int
    similar_places: int
    category_name: Optional[str] = None
    hourly: List[HourlyPoint]
    distribution: List[LevelCount]
    quiet_hour: Optional[int] = None
    busy_hour: Optional[int] = None
    verdict_basis: Optional[VerdictBasis] = None
    verdict: str
    similar_note: str
    expected_note: str


class PredictOut(BaseModel):
    id: str
    crowd_level: CrowdLevel
    scene: str
    summary: str
    disclaimer: str
    source: str
    analyzed_at: datetime
    location_name: str
    local_time: str
    crowd_count_min: Optional[int] = None
    crowd_count_max: Optional[int] = None
    crowd_count_note: str
    crowd_percentage: Optional[float] = None
    crowd_percentage_note: str
    insights: LocationInsights

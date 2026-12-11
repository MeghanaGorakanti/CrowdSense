"""Feedback submissions — validated, stored in Mongo, honest success only."""

from fastapi import APIRouter, Request

from lib.db import db
from lib.session import get_current_user
from models.app_models import FeedbackIn, FeedbackOut, new_id, utcnow

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.post("", response_model=FeedbackOut, status_code=201)
async def submit_feedback(payload: FeedbackIn, request: Request) -> FeedbackOut:
    user = await get_current_user(request)
    doc = {
        "id": new_id(),
        "user_id": user["id"] if user else None,
        "name": (payload.name or "").strip() or None,
        "email": (payload.email or "").strip() or None,
        "location": payload.location.strip(),
        "category": payload.category,
        "rating": payload.rating,
        "message": payload.message.strip(),
        "created_at": utcnow(),
    }
    result = await db.feedback.insert_one(doc)
    if result.inserted_id is None:
        from fastapi import HTTPException

        raise HTTPException(status_code=500, detail="The feedback could not be saved. Please try again.")
    return FeedbackOut(id=doc["id"], created_at=doc["created_at"])

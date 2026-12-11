"""Public sample location directory."""

from fastapi import APIRouter

from lib.db import db
from models.app_models import CategoryOut, LocationOut, LocationsOut

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("", response_model=LocationsOut)
async def list_locations() -> LocationsOut:
    category_docs = await db.location_categories.find().sort("name", 1).to_list(50)
    location_docs = (
        await db.locations.find({"is_active": True}).sort("name", 1).to_list(200)
    )
    return LocationsOut(
        categories=[CategoryOut(**c) for c in category_docs],
        locations=[LocationOut(**loc) for loc in location_docs],
    )

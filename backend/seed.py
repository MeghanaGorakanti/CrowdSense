"""Idempotent seed: sample location categories + clearly-labelled sample places.

Run: cd /app/backend && python seed.py
Not imported by server.py. Stands alone via lib.db (which self-loads .env).
"""

import asyncio

from lib.db import client, db, ensure_indexes

CATEGORIES = [
    {"name": "Shopping malls", "slug": "shopping-malls"},
    {"name": "Hospitals", "slug": "hospitals"},
    {"name": "Railway stations", "slug": "railway-stations"},
    {"name": "Bus stations", "slug": "bus-stations"},
    {"name": "Tourist places", "slug": "tourist-places"},
    {"name": "Restaurants", "slug": "restaurants"},
    {"name": "Government offices", "slug": "government-offices"},
]

LOCATIONS = [
    ("Shopping malls", "Metro Plaza Mall", "Hyderabad", "Sample: Punjagutta main road, near the metro station"),
    ("Shopping malls", "City Centre Arcade", "Bengaluru", "Sample: MG Road junction, opposite the bus stop"),
    ("Hospitals", "Sunrise General Hospital", "Hyderabad", "Sample: Banjara Hills road 12, outpatient block"),
    ("Hospitals", "Riverside Multi-Speciality", "Chennai", "Sample: Adyar corner, next to the bridge"),
    ("Railway stations", "Central Railway Station", "Hyderabad", "Sample: Nampally station approach road"),
    ("Railway stations", "Junction Station", "Vijayawada", "Sample: platform 1 entrance, station road"),
    ("Bus stations", "Inter-City Bus Terminal", "Hyderabad", "Sample: MGBS platform gate 3"),
    ("Bus stations", "Town Bus Stand", "Warangal", "Sample: main stand, near the clock tower"),
    ("Tourist places", "Old Fort Gateway", "Hyderabad", "Sample: Charminar surroundings, old city"),
    ("Tourist places", "Lake Promenade", "Bengaluru", "Sample: lakeside walkway, east entrance"),
    ("Restaurants", "The Family Kitchen", "Hyderabad", "Sample: Jubilee Hills road 36, ground floor"),
    ("Restaurants", "Spice Street Eatery", "Vijayawada", "Sample: MG road food street, shop 8"),
    ("Government offices", "Municipal Corporation Office", "Hyderabad", "Sample: Lower Tank Bund road, gate 1"),
    ("Government offices", "Regional Passport Seva Kendra", "Bengaluru", "Sample: Lalbagh road, complex B"),
]


async def seed() -> None:
    await ensure_indexes()

    existing = await db.location_categories.count_documents({})
    if existing == 0:
        await db.location_categories.insert_many(
            [{**c, "id": c["slug"]} for c in CATEGORIES]
        )
        print(f"seeded {len(CATEGORIES)} categories")
    else:
        print(f"categories already present ({existing}), skipping")

    existing_locations = await db.locations.count_documents({})
    if existing_locations == 0:
        cats = {c["name"]: c["slug"] for c in await db.location_categories.find().to_list(50)}
        docs = [
            {
                "id": slug,
                "name": name,
                "city": city,
                "address": address,
                "category_id": cats[category],
                "is_active": True,
            }
            for i, (category, name, city, address) in enumerate(LOCATIONS)
            for slug in [f"{cats[category]}-{i + 1}"]
        ]
        await db.locations.insert_many(docs)
        print(f"seeded {len(docs)} sample locations")
    else:
        print(f"locations already present ({existing_locations}), skipping")


if __name__ == "__main__":
    asyncio.run(seed())
    client.close()

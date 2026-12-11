# CrowdSense — living spec

Smart crowd prediction academic project. Ported from a Lovable/TanStack Start + Supabase
project into FastAPI + MongoDB + React 19 (Vite, Tailwind v4). The original design, colors,
fonts and page structure are kept.

## What the app does
- **Accounts**: email + password register / login / logout, private profile (edit display name).
  Passwords are PBKDF2-SHA256 hashed (stdlib). Sessions are httpOnly cookies (`crowdsense_session`,
  30 days) stored in `sessions`. No social login (Google and Lovable were removed at the user's request).
- **Sample location directory** (`/locations`): 7 categories, 14 sample places (seeded), search by
  name/city plus a category filter (`?q=`, `?category=<slug>`).
- **Predict using camera** (`/predict`): open the device camera (getUserMedia) or upload a JPEG/PNG/WebP
  image, then analyse it. The backend calls Gemini vision (`gemini-3-flash-preview` via emergentintegrations +
  EMERGENT_LLM_KEY) and returns crowd_level ∈ {Low, Medium, High, Very High} + scene + summary + disclaimer.
  **No person count is returned** (one photo can't be counted reliably). No fake results: a missing key → 503
  "not yet configured"; an LLM failure or unparseable reply → 502; a bad or too-small image → 422.
- **Prediction results (text + charts)**: before analysing, the user enters a location (free text with directory suggestions; it is resolved
  by location_id or by a case-insensitive name match → location_key = directory id, else the lowercased name, plus category_id) and the local
  date/time of the photo ("YYYY-MM-DDTHH:MM"). Gemini returns crowd_level, scene, summary, people_min/people_max (approximate range of VISIBLE
  people; may be null) and expected_hourly (24 values 1-4/null = the AI's TYPICAL pattern for this kind of place, NOT observed).
  insights.hourly = 24 rows {hour, actual, actual_count, similar, similar_count, expected}. null = no data, never zero.
    actual = avg score of real stored estimates for this place · similar = real estimates for OTHER directory places in the same category ·
    expected = AI expectation from the current photo.
  Verdict (quiet_hour, busy_hour, verdict_basis, verdict): the first source with 2+ hours AND differing values, in priority order actual → similar → ai_expected.
  Otherwise nulls + a "not enough data" sentence. A free-text place outside the directory has no similar data (similar_note explains why).
  UI: text facts (level + meaning, scene, summary, location, date/time, approximate people range, percentage "Not available", best time = verdict);
  a one-line verdict box (with a caveat when it is not based on this place's own data); source notes; a 24h bar chart (own bars coloured by level,
  blue = similar, grey dashed = AI); a 24h line chart (solid / dashed / dotted, breaking at gaps); Best time (green) and Avoid (red) highlighted
  areas; a donut of this place's level distribution; a colour key. Colours: Low #16a34a, Medium #eab308, High #f97316, Very High #dc2626.
- **Feedback** (`/feedback`): optional name/email, required location, category (Prediction Accuracy |
  Website Issue | Camera Issue | General Feedback), rating 1–5, message. Validated on both sides and
  saved to `feedback`. Success is shown only after a 201.
- **Features page**: lists only the 4 implemented features, and each card links to its working page.

## API (all under /api)
| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | {display_name, email, password≥8} → 201 user + cookie; 409 duplicate |
| POST | /auth/login | → 200 user + cookie; 401 "The email or password is incorrect." |
| POST | /auth/logout | 204, clears the cookie |
| GET | /auth/me | {user: null or user} |
| PATCH | /auth/profile | {display_name} needs a session (401 otherwise) |
| GET | /locations | {categories, locations} |
| POST | /feedback | 201 {id, created_at}; 422 on invalid input |
| POST | /predict/image | {image_base64 (data URL ok), mime_type, location_name, location_id?, local_time} → PredictOut incl. crowd_count_min/max + insights; 422 when location/time is missing |

## Data model (Mongo collections)
users(id, email unique lowercase, password_hash, display_name, created_at) · sessions(token, user_id,
expires_at) · location_categories(id=slug, name, slug) · locations(id, name, city, address, category_id,
is_active) · feedback(id, user_id?, name?, email?, location, category, rating, message, created_at) ·
predictions(id, crowd_level, scene, summary, user_id?, model, created_at).

## Seed
`cd backend && python seed.py` (idempotent) → 7 categories and 14 sample locations.

## Auth roles
A single role (member). There is no admin UI. The original admin page only showed counts and was not ported.

## Seed facts relevant to testing
- Metro Plaza Mall (shopping-malls-1) has 9+ real estimates at several hours (mostly Medium, one High) → its verdict is based on "actual".
- City Centre Arcade (shopping-malls-2) has only a couple of its own estimates → its verdict comes from similar places (Shopping malls).
- Any new free-text place (e.g. "Zz Test Place 123") → only 1 actual estimate, similar is "Not available", and the verdict falls back to ai_expected when the AI returns a varied pattern.

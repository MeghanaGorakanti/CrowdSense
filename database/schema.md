# MongoDB schema (database: value of DB_NAME, default "crowdsense")

Indexes are created automatically on backend start (backend/lib/db.py → INDEXES).

| Collection | Fields | Indexes |
|---|---|---|
| users | id (uuid), email (lowercase, unique), password_hash (pbkdf2_sha256), display_name, created_at | email unique, id unique |
| sessions | token, user_id, created_at, expires_at | token unique, user_id, expires_at |
| location_categories | id (= slug), name, slug | slug unique, name unique |
| locations | id, name, city, address, category_id, is_active | (is_active, name), category_id |
| feedback | id, user_id?, name?, email?, location, category, rating 1-5, message, created_at | (category, created_at desc), user_id |
| predictions | id, crowd_level, scene, summary, user_id?, model, created_at | created_at desc, user_id |

feedback.category is one of: Prediction Accuracy, Website Issue, Camera Issue, General Feedback.
predictions.crowd_level is one of: Low, Medium, High, Very High.
Seed data: `python backend/seed.py`.

# CrowdSense – Smart Crowd Prediction System

CrowdSense helps people choose a better time to visit public places. Take or upload a photo of a
place, and AI image analysis estimates how crowded it is. Every estimate is saved, so the hourly
charts get better as more people use the app.

**Stack:** React 19 + Vite + Tailwind CSS (frontend) · FastAPI + Python 3.11 (backend) ·
MongoDB (database) · Gemini vision through `emergentintegrations` (crowd image analysis).

---

## Features

| Feature | Where | What it does |
|---|---|---|
| Accounts | `/register`, `/login`, `/profile` | Email + password sign-up and login (passwords hashed with PBKDF2-SHA256), private profile, sign out |
| Location directory | `/locations` | 14 sample places in 7 categories, with search and a category filter |
| Predict using camera | `/predict` | Open the camera or upload a photo, then get an AI crowd level: Low / Medium / High / Very High |
| Text results | `/predict` | Crowd level and meaning, explanation, approximate number of people visible, location, date/time, best time to visit |
| Prediction charts | `/predict` | 24-hour bar and line charts plus a donut chart, combining three labelled sources: **this place (real estimates)**, **similar places (real estimates)**, **AI expectation (not observed)**. Hours without data stay empty and are never shown as zero. The quietest and busiest hours are highlighted. |
| Feedback | `/feedback` | Validated form (name, email, location, category, 1–5 stars, message) saved to MongoDB |

No results are faked. With no AI key set, the camera page says prediction is "not yet configured".
If an analysis fails, you see an error message instead of a result.

---

## Project structure

```
CrowdSense-Updated/
├── README.md               ← this file
├── Dockerfile              ← production image (builds the frontend, runs the backend)
├── render.yaml             ← Render Blueprint (one-click deploy)
├── .gitignore / .dockerignore
├── backend/
│   ├── server.py           ← FastAPI app; all routes live under /api
│   ├── seed.py             ← loads the sample categories and locations (safe to re-run)
│   ├── requirements.txt    ← Python dependencies
│   ├── .env.example        ← copy to .env and fill in
│   ├── lib/                ← db.py (Mongo + indexes), session.py (password hashing, sessions), spa.py (serves the built site)
│   ├── models/app_models.py← request and response models
│   ├── routers/            ← auth.py, locations.py, feedback.py, predict.py (crowd prediction model code)
│   └── tests/              ← API tests (pytest)
├── frontend/
│   ├── package.json        ← JavaScript dependencies and scripts
│   ├── .env.example
│   ├── public/             ← images and icons (hero.jpg, favicons)
│   └── src/                ← pages/, components/, lib/ (API calls, types)
├── database/schema.md      ← MongoDB collections and indexes
├── docs/SPEC.md            ← detailed functional spec
└── original-reference/     ← the original Supabase schema (reference only)
```

### About the prediction model
`backend/routers/predict.py` sends the photo to the **Gemini vision** model
(`gemini-3-flash-preview`) with strict instructions. The model returns JSON with a crowd level, a
scene description, a summary, an approximate range of visible people, and a typical 24-hour
pattern for that kind of place. The backend checks every field and rejects unreadable replies,
then stores the estimate in MongoDB. The hourly charts are averages of those stored estimates.
This is an AI estimate, not a trained crowd-counting network, and the app labels it that way.

---

## 1. Extract the ZIP

- **Windows:** right-click `CrowdSense-Updated.zip`, choose **Extract All…**, then **Extract**.
- **macOS:** double-click the ZIP.
- **Linux:** `unzip CrowdSense-Updated.zip`

Then open a terminal in the extracted folder:
```bash
cd CrowdSense-Updated
```

## 2. Install the requirements

Install these once:
1. **Python 3.11 or newer**: https://www.python.org/downloads/ (on Windows, tick "Add Python to PATH")
2. **Node.js 20 or newer** (version 22 or 24 recommended): https://nodejs.org
3. **Yarn 1.x**: `npm install -g yarn`
4. **MongoDB**, either of these:
   - Local: install MongoDB Community Server from https://www.mongodb.com/try/download/community and start it, or
   - Cloud: create a free cluster at https://www.mongodb.com/atlas and copy its connection string

## 3. Install dependencies

**Backend:**
```bash
cd backend
python -m venv .venv
# Windows:      .venv\Scripts\activate
# macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt
cd ..
```
(`requirements.txt` already includes the extra package index that `emergentintegrations` needs.)

**Frontend:**
```bash
cd frontend
yarn install
cd ..
```

## 4. Configure environment variables

```bash
# Windows
copy backend\.env.example backend\.env
# macOS/Linux
cp backend/.env.example backend/.env
```
Open `backend/.env` and set:

| Variable | Example | Needed for |
|---|---|---|
| `MONGO_URL` | `mongodb://localhost:27017` or your Atlas `mongodb+srv://…` string | everything |
| `DB_NAME` | `crowdsense` | everything |
| `EMERGENT_LLM_KEY` | your Emergent Universal Key (Emergent → Profile → Universal Key) | camera prediction |
| `CORS_ORIGINS` | `http://localhost:3000` | local dev |
| `COOKIE_SECURE` | `0` locally, `1` on HTTPS | login cookies |

The frontend needs no variables. If you want, copy `frontend/.env.example` to `frontend/.env`.

## 5. Run the project locally

**Terminal 1, backend:**
```bash
cd backend
# activate the virtual environment first (see step 3)
python seed.py                                     # sample locations (safe to repeat)
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```
Check it: open http://localhost:8001/api/. You should see `{"message":"CrowdSense API","status":"ok"}`.

**Terminal 2, frontend:**
```bash
cd frontend
yarn dev
```
Open **http://localhost:3000**.

**Optional: production-style run (one server, like Render):**
```bash
cd frontend && yarn build && cd ..
cd backend
# macOS/Linux:
SERVE_FRONTEND_DIR=../frontend/dist uvicorn server:app --port 8001
# Windows PowerShell:
#   $env:SERVE_FRONTEND_DIR="../frontend/dist"; uvicorn server:app --port 8001
```
Then open http://localhost:8001. The website and the API are served together.

## 6. Test all features

### Manual checklist
1. **Register:** go to `/register`, enter a name, an email and a password of 8+ characters. You land on your profile ("Hello, <name>.").
2. **Log out, then log in:** click the sign-out icon, then log in with the same details. You land on your profile again.
3. **Error messages:** a wrong password shows *"The email or password is incorrect."* Registering the same email twice shows *"This email already has an account. Please log in."*
4. **Locations:** on `/locations`, search "Hyderabad" or pick a category.
5. **Camera:** on `/predict`, click **Open camera**, allow access, then **Capture photo**. If you deny access, a clear message appears and you can upload instead. The camera only works on `http://localhost` or `https://`.
6. **Upload and prediction:** click **Upload image**, choose a photo of a crowded place, enter a place (for example *Metro Plaza Mall*) and a date/time, then click **Analyse image**. You get the crowd level, the people range, an explanation and the best time to visit.
7. **Charts:** below the result you see the verdict, the 24-hour bar and line charts, the donut chart and the colour key. Analyse more photos of the same place at different times, and of other places in the same category, to see all three sources fill in.
8. **Feedback:** on `/feedback`, submitting empty shows a validation error. A valid form shows *"Your feedback was saved."*

### Automated API tests
With the backend running (and `EMERGENT_LLM_KEY` set for the prediction tests):
```bash
cd backend
pytest            # runs tests/ against http://localhost:8001 (set BACKEND_URL to test another server)
```

## 7. Push the project to GitHub

1. Create an empty repository on https://github.com/new (do not add a README).
2. In the `CrowdSense-Updated` folder:
```bash
git init
git add .
git commit -m "CrowdSense: initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
`.gitignore` keeps out `node_modules`, virtual environments, build output and your real `.env` files.
Never commit `backend/.env`.

## 8. Deploy on Render

Render runs CrowdSense as **one web service**. The Docker image builds the React site, and FastAPI
serves both the site and `/api` on the same domain, so login cookies work. Render has no managed
MongoDB, so use **MongoDB Atlas**, which has a free tier.

### 8.1 Prepare MongoDB Atlas
1. Create a free cluster at https://www.mongodb.com/atlas.
2. **Database Access:** add a database user with a password.
3. **Network Access:** add `0.0.0.0/0`, because Render's outgoing IP addresses change.
4. **Connect → Drivers:** copy the connection string, for example
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.

### 8.2 Option A: one-click Blueprint (recommended)
1. Push the project to GitHub (step 7).
2. On https://dashboard.render.com click **New → Blueprint** and pick your repository.
3. Render reads `render.yaml` and asks for:
   - `MONGO_URL`: your Atlas connection string
   - `EMERGENT_LLM_KEY`: your Emergent Universal Key
4. Click **Apply**. The first build takes a few minutes.
5. Open `https://<your-service>.onrender.com`.

### 8.3 Option B: create the web service by hand
**New → Web Service** → connect the repository, then set:

| Setting | Value |
|---|---|
| Language / Runtime | **Docker** |
| Dockerfile path | `./Dockerfile` |
| Docker build context | `.` |
| Build command | *(none: the Dockerfile builds everything)* |
| Start command | *(none: the Dockerfile `CMD` runs `python seed.py && uvicorn server:app --host 0.0.0.0 --port $PORT`)* |
| Health check path | `/api/` |
| Environment variables | `MONGO_URL`, `DB_NAME=crowdsense`, `EMERGENT_LLM_KEY`, `COOKIE_SECURE=1`, `CORS_ORIGINS=*` |

What the Dockerfile does, if you ever need to deploy without Docker:
- **Build:** `cd frontend && yarn install --frozen-lockfile && yarn build && cd ../backend && pip install -r requirements.txt`
- **Start:** `cd backend && python seed.py && SERVE_FRONTEND_DIR=../frontend/dist uvicorn server:app --host 0.0.0.0 --port $PORT`

### 8.4 After deploying
- Check `https://<your-service>.onrender.com/api/`. It should return `{"status":"ok"}`.
- Run through the manual checklist in step 6 on the live site. The camera works there because Render uses HTTPS.
- Free Render services sleep when idle, so the first request after a pause can take about a minute.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `KeyError: 'MONGO_URL'` | `backend/.env` is missing; copy `.env.example` (step 4) |
| Backend cannot connect to MongoDB | start MongoDB locally, or check the Atlas user, password and Network Access |
| `No matching distribution found for emergentintegrations` | upgrade pip (`python -m pip install --upgrade pip`) and check that the first lines of `requirements.txt` are intact |
| Camera page says "not yet configured" | set `EMERGENT_LLM_KEY` in `backend/.env` (or on Render) and restart the backend |
| Camera does not open | allow camera permission in the browser; use `localhost` or `https://` |
| Login works locally but not on Render | make sure `COOKIE_SECURE=1` and you open the `https://` address |
| Frontend shows network errors | the backend must be running on port 8001 while you use `yarn dev` |

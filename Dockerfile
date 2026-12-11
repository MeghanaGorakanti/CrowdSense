# CrowdSense — single-service production image (used by Render).
# Stage 1 builds the React frontend; stage 2 runs FastAPI, which serves /api AND the built site.

# ---------- 1. build the frontend ----------
FROM node:24-bookworm-slim AS web
WORKDIR /build/frontend
COPY frontend/package.json frontend/yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY frontend/ ./
# Dev-only editor plugins are switched off for the production build.
ENV DISABLE_VISUAL_EDITS=true \
    DISABLE_EMERGENT_OVERLAY=true \
    DISABLE_HOT_RELOAD=true
RUN yarn build

# ---------- 2. run the backend ----------
FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install -r requirements.txt
COPY backend/ ./
COPY --from=web /build/frontend/dist /app/frontend_dist
ENV SERVE_FRONTEND_DIR=/app/frontend_dist
EXPOSE 8001
# seed.py is idempotent (inserts sample locations only when empty); Render injects $PORT.
CMD ["sh", "-c", "python seed.py && exec uvicorn server:app --host 0.0.0.0 --port ${PORT:-8001}"]

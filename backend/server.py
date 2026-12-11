import asyncio
from contextlib import asynccontextmanager, suppress

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from fastapi import APIRouter

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from lib.db import client, db, ensure_indexes

from routers.auth import router as auth_router
from routers.feedback import router as feedback_router
from routers.locations import router as locations_router
from routers.predict import router as predict_router


# Startup runs before the yield, shutdown after it.
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.index_task = asyncio.create_task(ensure_indexes())  # background: a big index build must not block boot
    yield
    app.state.index_task.cancel()  # stop a build still running before its client closes
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()


# Create the main app without a prefix
app = FastAPI(lifespan=lifespan)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"message": "CrowdSense API", "status": "ok"}


# Feature routers, each exposing its own APIRouter under /api
api_router.include_router(auth_router)
api_router.include_router(locations_router)
api_router.include_router(feedback_router)
api_router.include_router(predict_router)

# Include the router in the main app — keep this last so every route above it is served
app.include_router(api_router)

# Production (Render): also serve the built React app. No-op unless SERVE_FRONTEND_DIR is set.
from lib.spa import mount_frontend  # noqa: E402

mount_frontend(app)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

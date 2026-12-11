"""Production-only: serve the built React app (frontend/dist) from FastAPI.

Enabled only when SERVE_FRONTEND_DIR points at a built `dist` folder (set in the Dockerfile
for Render). In local dev and the preview the Vite dev server serves the frontend instead,
so this is a no-op. API routes are registered first, so /api/* is never shadowed.
"""

import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


def mount_frontend(app: FastAPI) -> None:
    dist_dir = os.environ.get("SERVE_FRONTEND_DIR", "").strip()
    if not dist_dir:
        return
    dist = Path(dist_dir).resolve()
    index = dist / "index.html"
    if not index.is_file():
        raise RuntimeError(f"SERVE_FRONTEND_DIR={dist} has no index.html — run `yarn build` first.")

    if (dist / "assets").is_dir():
        app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="Not Found")
        candidate = (dist / full_path).resolve()
        # Real files (favicon, hero.jpg, …) are served as-is; every other path is a client route.
        if full_path and candidate.is_file() and dist in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(index)

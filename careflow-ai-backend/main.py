"""
CareFlow AI — FastAPI application entry point.

    uvicorn main:app --reload --port 8000

Interactive API docs (Swagger UI):  http://localhost:8000/docs
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from config import settings
from database import SessionLocal, init_db
from routers import (
    ai,
    auth,
    diet_plans,
    doctors,
    emergencies,
    facilities,
    handovers,
    workspace,
    notifications,
    patients,
    progress,
)

logger = logging.getLogger("careflow")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    if settings.AUTO_SEED_ON_STARTUP:
        import seed

        with SessionLocal() as db:
            if seed.is_empty(db):
                seed.seed(db)
                logger.info("Database was empty — seeded fictional demo data.")
    yield


app = FastAPI(
    title="CareFlow AI API",
    version="1.0.0",
    description=(
        "Backend for the CareFlow AI patient-support and healthcare-workflow app "
        "(academic project, fictional data only).\n\n"
        "**How to try it:** call `POST /api/auth/login` below, copy the returned "
        "`token`, click the **Authorize** button, and paste it in.\n\n"
        "**Safety:** this system does not diagnose, prescribe, or replace "
        "clinicians. The AI endpoints are decision support; the risk-prediction "
        "endpoint is EXPERIMENTAL (synthetic training data, not clinically validated)."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Consistent error shape: always {"detail": "<human readable string>"} ----
@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        loc = [str(p) for p in err["loc"] if p not in ("body", "query", "path")]
        errors.append({"field": ".".join(loc) or "request", "message": err["msg"]})
    summary = "; ".join(f"{e['field']}: {e['message']}" for e in errors) or "Invalid request."
    return JSONResponse(status_code=422, content={"detail": f"Validation failed — {summary}", "errors": errors})


@app.exception_handler(Exception)
async def unhandled_error_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled error", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


API_PREFIX = "/api"
for module in (auth, patients, doctors, facilities, diet_plans, progress, emergencies, notifications, ai, handovers, workspace):
    app.include_router(module.router, prefix=API_PREFIX)


@app.get(f"{API_PREFIX}/health", tags=["meta"])
def health():
    return {"status": "ok"}


# Serve the built UI and API on one local origin. Deep links survive refresh.
from pathlib import Path
from fastapi import HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

dist = Path(__file__).resolve().parent.parent / "dist"
if (dist / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")


@app.get("/{route:path}", include_in_schema=False)
def frontend(route: str):
    if route == "api" or route.startswith("api/"):
        raise HTTPException(404, "Unknown API endpoint.")
    if route == "favicon.svg" and (dist / route).is_file():
        return FileResponse(dist / route)
    if (dist / "index.html").is_file():
        return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})
    return RedirectResponse(url="/docs")

"""
Centralized configuration, read from environment variables (.env).

Copy .env.example to .env and adjust values before running in anything other
than local development. SECRET_KEY in particular MUST be overridden for any
non-throwaway deployment.
"""
from __future__ import annotations

import os
from pathlib import Path

try:
    # python-dotenv is a listed dependency; load .env into os.environ if present.
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # pragma: no cover - dotenv is always installed per requirements.txt
    pass

BASE_DIR = Path(__file__).resolve().parent


def _get_bool(name: str, default: bool) -> bool:
    val = os.getenv(name)
    if val is None:
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}


def _get_list(name: str, default: list[str]) -> list[str]:
    val = os.getenv(name)
    if not val:
        return default
    return [item.strip() for item in val.split(",") if item.strip()]


class Settings:
    # --- Database -----------------------------------------------------
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'careflow.db'}")

    # --- Auth / JWT -----------------------------------------------------
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "dev-only-insecure-secret-key-change-me-00000000000000000000000000",
    )
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))

    # --- CORS -----------------------------------------------------------
    CORS_ORIGINS: list[str] = _get_list(
        "CORS_ORIGINS",
        [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ],
    )

    # --- Seeding ----------------------------------------------------------
    AUTO_SEED_ON_STARTUP: bool = _get_bool("AUTO_SEED_ON_STARTUP", True)

    # --- Demo account passwords (seeded only; change for anything real) ---
    DEMO_ADMIN_PASSWORD: str = os.getenv("DEMO_ADMIN_PASSWORD", "admin123")
    DEMO_DOCTOR_PASSWORD: str = os.getenv("DEMO_DOCTOR_PASSWORD", "doctor123")
    DEMO_NURSE_PASSWORD: str = os.getenv("DEMO_NURSE_PASSWORD", "nurse123")


settings = Settings()

if settings.SECRET_KEY.startswith("dev-only-insecure"):
    import warnings

    warnings.warn(
        "Using the default development SECRET_KEY. Set SECRET_KEY in your .env "
        "file before deploying this anywhere other than your own machine.",
        stacklevel=2,
    )

from __future__ import annotations

import os
from pathlib import Path

DEFAULT_ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"


def artifact_dir() -> Path:
    """Where the trained model + metrics live. Override with AI_ARTIFACT_DIR."""
    return Path(os.getenv("AI_ARTIFACT_DIR", str(DEFAULT_ARTIFACT_DIR)))

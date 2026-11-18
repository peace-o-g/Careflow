"""
Test fixtures. Every test run uses a throw-away SQLite file and a throw-away
AI-artifact directory, so tests never touch your real careflow.db or any model
you trained. Environment variables are set BEFORE the app is imported because
config.py reads them at import time.
"""
from __future__ import annotations

import os
import sys
import tempfile
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="careflow-tests-"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_TMP / 'test.db').as_posix()}"
os.environ["AI_ARTIFACT_DIR"] = str(_TMP / "artifacts")
os.environ["SECRET_KEY"] = "test-secret-key-not-for-production-0123456789abcdef0123456789"
os.environ["AUTO_SEED_ON_STARTUP"] = "true"

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import seed  # noqa: E402
from main import app  # noqa: E402

PASSWORDS = {"Admin": "admin123", "Doctor": "doctor123", "Nurse": "nurse123"}
EMAILS = {
    "Admin": "admin@careflow.demo",
    "Doctor": "doctor@careflow.demo",
    "Nurse": "nurse@careflow.demo",
}


@pytest.fixture(autouse=True)
def fresh_database():
    """Reset + reseed before every test so tests are independent."""
    seed.run(reset=True)
    yield


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def login(client: TestClient, role: str) -> str:
    res = client.post(
        "/api/auth/login",
        json={"email": EMAILS[role], "password": PASSWORDS[role], "role": role},
    )
    assert res.status_code == 200, res.text
    return res.json()["token"]


@pytest.fixture()
def admin(client):
    return {"Authorization": f"Bearer {login(client, 'Admin')}"}


@pytest.fixture()
def doctor(client):
    return {"Authorization": f"Bearer {login(client, 'Doctor')}"}


@pytest.fixture()
def nurse(client):
    return {"Authorization": f"Bearer {login(client, 'Nurse')}"}


@pytest.fixture(scope="session")
def trained_model_dir():
    """Train a small model once into the temp artifact dir (synthetic data)."""
    from ai.train import main as train_main

    out = Path(os.environ["AI_ARTIFACT_DIR"])
    train_main(["--rows", "1500", "--seed", "7", "--out-dir", str(out)])
    return out


def new_patient_payload(**overrides) -> dict:
    payload = {
        "name": "Test Patient",
        "age": 40,
        "gender": "Female",
        "phone": "+91 90000 00000",
        "email": "test.patient@example.com",
        "address": "1 Test Street",
        "medicalHistory": "None",
        "condition": "Observation",
        "status": "Stable",
        "priority": "Low",
        "admissionDate": "2026-10-01",
    }
    payload.update(overrides)
    return payload

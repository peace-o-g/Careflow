"""
Populate the database with FICTIONAL demo data (no real patient information).

    python seed.py            # seed only if the database is empty
    python seed.py --reset    # drop every table, recreate, and seed again

The records are the same ones the frontend originally shipped as mock data
(seed_data/*.json), so the UI looks exactly as it did. Their timestamps are
shifted so the "current moment" in the demo is *now* — the dashboard shows
"2h ago" rather than a date weeks in the past.

Demo logins (override the passwords with DEMO_*_PASSWORD in .env):
    admin@careflow.demo   / admin123   (Admin)
    doctor@careflow.demo  / doctor123  (Doctor)
    nurse@careflow.demo   / nurse123   (Nurse)
These exist for local development only. Never keep them on a real deployment.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path

from sqlalchemy.orm import Session

import models
from config import settings
from database import Base, SessionLocal, engine, init_db
from services.security import hash_password

SEED_DIR = Path(__file__).resolve().parent / "seed_data"

# The moment the original mock data considered "now".
ORIGINAL_ANCHOR = dt.datetime(2026, 9, 15, 10, 0, 0)


def _load(name: str) -> list[dict]:
    with open(SEED_DIR / f"{name}.json", encoding="utf-8") as fh:
        return json.load(fh)


def _shift(delta: dt.timedelta):
    def shift_dt(value: str | None) -> dt.datetime | None:
        if not value:
            return None
        return dt.datetime.fromisoformat(value) + delta

    def shift_date(value: str) -> dt.date:
        return (dt.datetime.fromisoformat(value) + delta).date()

    return shift_dt, shift_date


def is_empty(db: Session) -> bool:
    return db.query(models.User).count() == 0 and db.query(models.Patient).count() == 0


def seed(db: Session) -> None:
    now = dt.datetime.utcnow().replace(microsecond=0)
    delta = now - ORIGINAL_ANCHOR
    shift_dt, shift_date = _shift(delta)

    # --- Doctors, facilities (no dependencies) -------------------------
    for d in _load("doctors"):
        db.add(
            models.Doctor(
                id=d["id"],
                name=d["name"],
                specialization=d["specialization"],
                department=d["department"],
                availability=d["availability"],
                contact_phone=d["contactPhone"],
                contact_email=d["contactEmail"],
                status=d["status"],
            )
        )
    for f in _load("facilities"):
        db.add(
            models.Facility(
                id=f["id"],
                name=f["name"],
                type=f["type"],
                total_capacity=f["totalCapacity"],
                occupied=f["occupied"],
            )
        )
    db.flush()

    # --- Patients (diet_plan_id is linked after the plans exist) -------
    patients = _load("patients")
    for p in patients:
        db.add(
            models.Patient(
                id=p["id"],
                name=p["name"],
                age=p["age"],
                gender=p["gender"],
                phone=p["phone"],
                email=p["email"],
                address=p["address"],
                medical_history=p["medicalHistory"],
                condition=p["condition"],
                status=p["status"],
                priority=p["priority"],
                admission_date=shift_date(p["admissionDate"]),
                assigned_doctor_id=p["assignedDoctorId"],
                facility_id=p["facilityId"],
                diet_plan_id=None,
                progress_percent=p["progressPercent"],
                requires_attention=p["requiresAttention"],
                last_update=shift_dt(p["lastUpdate"]),
                next_follow_up=shift_dt(p["nextFollowUp"]),
            )
        )
    db.flush()

    # Initial assignment-history rows for patients that already have a doctor.
    n = 0
    for p in patients:
        if p["assignedDoctorId"]:
            n += 1
            db.add(
                models.DoctorAssignment(
                    id=f"DA{n}",
                    patient_id=p["id"],
                    doctor_id=p["assignedDoctorId"],
                    previous_doctor_id=None,
                    assigned_at=shift_dt(p["lastUpdate"]) or now,
                    assigned_by="Demo seed data",
                )
            )
    db.flush()

    for plan in _load("diet_plans"):
        meals = plan["meals"]
        db.add(
            models.DietPlan(
                id=plan["id"],
                name=plan["name"],
                patient_id=plan["patientId"],
                dietary_restrictions=plan["dietaryRestrictions"],
                breakfast=meals["breakfast"],
                lunch=meals["lunch"],
                dinner=meals["dinner"],
                snacks=meals["snacks"],
                notes=plan["notes"],
                adherence_percent=plan["adherencePercent"],
                created_date=shift_date(plan["createdDate"]),
            )
        )
    db.flush()
    for p in patients:
        if p["dietPlanId"]:
            db.get(models.Patient, p["id"]).diet_plan_id = p["dietPlanId"]

    for e in _load("progress"):
        db.add(
            models.ProgressEntry(
                id=e["id"],
                patient_id=e["patientId"],
                date=shift_dt(e["date"]),
                parameter=e["parameter"],
                value=e["value"],
                notes=e["notes"],
                status=e["status"],
            )
        )

    for e in _load("emergencies"):
        resolved = e["status"] == "Resolved"
        when = shift_dt(e["time"])
        db.add(
            models.EmergencyRecord(
                id=e["id"],
                patient_id=e["patientId"],
                severity=e["severity"],
                trigger=e["trigger"],
                reason=e["reason"],
                time=when,
                assigned_doctor_id=e["assignedDoctorId"],
                facility_id=e["facilityId"],
                notes=e["notes"],
                status=e["status"],
                created_by="Demo seed data",
                resolved_by="Demo seed data" if resolved else None,
                resolved_at=when + dt.timedelta(hours=2) if resolved else None,
            )
        )

    for n in _load("notifications"):
        db.add(
            models.AppNotification(
                id=n["id"],
                type=n["type"],
                title=n["title"],
                message=n["message"],
                time=shift_dt(n["time"]),
                read=n["read"],
                patient_id=n.get("patientId"),
            )
        )

    # --- Demo login accounts --------------------------------------------
    db.add_all(
        [
            models.User(
                id="U1",
                name="Ishaan Verma",
                email="admin@careflow.demo",
                hashed_password=hash_password(settings.DEMO_ADMIN_PASSWORD),
                role="Admin",
            ),
            models.User(
                id="U2",
                name="Dr. Anjali Mehta",
                email="doctor@careflow.demo",
                hashed_password=hash_password(settings.DEMO_DOCTOR_PASSWORD),
                role="Doctor",
                doctor_profile_id="D1",
            ),
            models.User(
                id="U3",
                name="Priyanka Das",
                email="nurse@careflow.demo",
                hashed_password=hash_password(settings.DEMO_NURSE_PASSWORD),
                role="Nurse",
            ),
        ]
    )
    db.commit()


def run(reset: bool = False) -> bool:
    """Returns True if data was seeded."""
    if reset:
        Base.metadata.drop_all(bind=engine)
    init_db()
    with SessionLocal() as db:
        if not is_empty(db):
            return False
        seed(db)
        return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed the CareFlow AI database with fictional demo data.")
    parser.add_argument("--reset", action="store_true", help="Drop all tables first.")
    args = parser.parse_args()
    did = run(reset=args.reset)
    print("Seeded demo data." if did else "Database already contains data — nothing seeded (use --reset to start over).")

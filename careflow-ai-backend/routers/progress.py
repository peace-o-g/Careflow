"""
Progress / vitals endpoints.

    GET  /api/progress                      all entries (what the frontend loads; it filters per patient client-side)
    POST /api/progress                      add an entry (patientId in body)
    GET  /api/patients/{id}/progress        one patient's history, oldest -> newest
    POST /api/patients/{id}/progress        same as POST /api/progress, patientId taken from the URL
    GET  /api/patients/{id}/progress/trends per-parameter numeric series, ready for charting
"""
from __future__ import annotations

import datetime as dt
import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Role
from schemas import ProgressEntryCreate, ProgressEntryForPatient, ProgressEntryOut
from services.deps import get_current_user, require_roles
from services.id_gen import generate_next_id

router = APIRouter(tags=["progress"])

STAFF_ALL = (Role.ADMIN, Role.DOCTOR, Role.NURSE)


def _create_entry(db: Session, payload: ProgressEntryCreate) -> models.ProgressEntry:
    patient = db.get(models.Patient, payload.patient_id)
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    entry = models.ProgressEntry(
        id=generate_next_id(db, models.ProgressEntry, "PR", width=3),
        **payload.model_dump(),
    )
    db.add(entry)
    patient.last_update = dt.datetime.utcnow()
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/progress", response_model=list[ProgressEntryOut])
def list_all_progress(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    return db.query(models.ProgressEntry).order_by(models.ProgressEntry.id).all()


@router.post("/progress", response_model=ProgressEntryOut, status_code=status.HTTP_201_CREATED)
def add_progress(
    payload: ProgressEntryCreate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    return _create_entry(db, payload)


@router.get("/patients/{patient_id}/progress", response_model=list[ProgressEntryOut])
def patient_progress(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    if db.get(models.Patient, patient_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    return (
        db.query(models.ProgressEntry)
        .filter(models.ProgressEntry.patient_id == patient_id)
        .order_by(models.ProgressEntry.date)
        .all()
    )


@router.post(
    "/patients/{patient_id}/progress",
    response_model=ProgressEntryOut,
    status_code=status.HTTP_201_CREATED,
)
def add_patient_progress(
    patient_id: str,
    payload: ProgressEntryForPatient,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    return _create_entry(
        db, ProgressEntryCreate(patient_id=patient_id, **payload.model_dump())
    )


_NUMBER = re.compile(r"-?\d+(\.\d+)?")


@router.get("/patients/{patient_id}/progress/trends")
def patient_progress_trends(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    if db.get(models.Patient, patient_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    entries = (
        db.query(models.ProgressEntry)
        .filter(models.ProgressEntry.patient_id == patient_id)
        .order_by(models.ProgressEntry.date)
        .all()
    )
    series: dict[str, list[dict]] = {}
    for e in entries:
        match = _NUMBER.search(e.value)
        if not match:
            continue
        series.setdefault(e.parameter.value, []).append(
            {
                "date": e.date.isoformat(),
                "value": float(match.group(0)),
                "raw": e.value,
                "status": e.status.value,
            }
        )
    return {"patientId": patient_id, "series": series}

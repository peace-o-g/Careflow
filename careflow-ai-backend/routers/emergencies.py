"""
Emergency alert endpoints.

Alerts are raised and managed by authorized staff. The rule engine and the
ML module only ever SUGGEST — they never create, escalate or resolve an alert.

    GET   /api/emergencies
    POST  /api/emergencies
    GET   /api/emergencies/rules                          configured suggestion rules
    GET   /api/emergencies/rule-suggestions/{patient_id}  rules tripped by latest vitals (suggestions only)
    GET   /api/emergencies/{id}
    PATCH /api/emergencies/{id}/acknowledge
    PATCH /api/emergencies/{id}/escalate
    PATCH /api/emergencies/{id}/resolve
"""
from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import EmergencySeverity, EmergencyStatus, NotificationType, PatientStatus, Role
from schemas import EmergencyCreate, EmergencyOut, RuleSuggestionOut
from services.deps import get_current_user, require_roles
from services.escalation import evaluate_rules, load_rules
from services.id_gen import generate_next_id
from services.notify import add_notification

router = APIRouter(prefix="/emergencies", tags=["emergencies"])

STAFF_ALL = (Role.ADMIN, Role.DOCTOR, Role.NURSE)


def _get_or_404(db: Session, emergency_id: str) -> models.EmergencyRecord:
    record = db.get(models.EmergencyRecord, emergency_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency not found.")
    return record


def _ensure_open(record: models.EmergencyRecord) -> None:
    if record.status == EmergencyStatus.RESOLVED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="This emergency is already resolved."
        )


@router.get("", response_model=list[EmergencyOut])
def list_emergencies(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    return db.query(models.EmergencyRecord).order_by(models.EmergencyRecord.time.desc()).all()


@router.post("", response_model=EmergencyOut, status_code=status.HTTP_201_CREATED)
def create_emergency(
    payload: EmergencyCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    patient = db.get(models.Patient, payload.patient_id)
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    if payload.assigned_doctor_id and not db.get(models.Doctor, payload.assigned_doctor_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="assignedDoctorId not found.")
    if payload.facility_id and not db.get(models.Facility, payload.facility_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="facilityId not found.")

    now = dt.datetime.utcnow()
    record = models.EmergencyRecord(
        id=generate_next_id(db, models.EmergencyRecord, "E"),
        patient_id=payload.patient_id,
        severity=payload.severity,
        trigger=payload.trigger or "Manually reported by staff",
        reason=payload.reason,
        time=payload.time or now,
        assigned_doctor_id=payload.assigned_doctor_id,
        facility_id=payload.facility_id,
        notes=payload.notes,
        status=payload.status or EmergencyStatus.ACTIVE,
        created_by=user.name,
    )
    db.add(record)

    # Same side effects the UI applies locally: flag the patient and notify staff.
    patient.requires_attention = True
    patient.status = PatientStatus.CRITICAL
    patient.last_update = now
    add_notification(
        db,
        NotificationType.EMERGENCY_ALERT,
        f"{payload.severity.value} alert — {patient.name}",
        payload.reason,
        patient.id,
    )
    db.commit()
    db.refresh(record)
    return record


# NOTE: the fixed-path routes below must be declared before "/{emergency_id}".
@router.get("/rules")
def get_rules(_user: models.User = Depends(get_current_user)):
    return {
        "note": (
            "Suggestion rules only. Thresholds are placeholders unless "
            "clinically_reviewed is true; nothing here acts automatically."
        ),
        "rules": load_rules(),
    }


@router.get("/rule-suggestions/{patient_id}", response_model=list[RuleSuggestionOut])
def rule_suggestions(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    if db.get(models.Patient, patient_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    entries = (
        db.query(models.ProgressEntry).filter(models.ProgressEntry.patient_id == patient_id).all()
    )
    return evaluate_rules(entries)


@router.get("/{emergency_id}", response_model=EmergencyOut)
def get_emergency(
    emergency_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    return _get_or_404(db, emergency_id)


@router.patch("/{emergency_id}/acknowledge", response_model=EmergencyOut)
def acknowledge_emergency(
    emergency_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    record = _get_or_404(db, emergency_id)
    _ensure_open(record)
    record.status = EmergencyStatus.BEING_HANDLED
    record.acknowledged_by = user.name
    record.acknowledged_at = dt.datetime.utcnow()
    db.commit()
    db.refresh(record)
    return record


@router.patch("/{emergency_id}/escalate", response_model=EmergencyOut)
def escalate_emergency(
    emergency_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    record = _get_or_404(db, emergency_id)
    _ensure_open(record)
    record.severity = EmergencySeverity.CRITICAL
    record.status = EmergencyStatus.BEING_HANDLED
    record.escalated_by = user.name
    record.escalated_at = dt.datetime.utcnow()
    db.commit()
    db.refresh(record)
    return record


@router.patch("/{emergency_id}/resolve", response_model=EmergencyOut)
def resolve_emergency(
    emergency_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    record = _get_or_404(db, emergency_id)
    _ensure_open(record)
    record.status = EmergencyStatus.RESOLVED
    record.resolved_by = user.name
    record.resolved_at = dt.datetime.utcnow()
    db.commit()
    db.refresh(record)
    return record

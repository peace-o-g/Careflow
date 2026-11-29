"""
Patient CRUD + doctor/facility/diet assignment endpoints.

Route map (matches the comments already written into the frontend's
src/services/api.ts):
    GET    /api/patients
    POST   /api/patients
    GET    /api/patients/{id}
    PUT    /api/patients/{id}
    DELETE /api/patients/{id}
    PATCH  /api/patients/{id}/assign-doctor
    PATCH  /api/patients/{id}/assign-facility
    PATCH  /api/patients/{id}/assign-diet
"""
from __future__ import annotations

import datetime as dt
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Priority, Role
from schemas import (
    AssignDietBody,
    AssignDoctorBody,
    AssignFacilityBody,
    AssignmentHistoryOut,
    PatientCreate,
    PatientOut,
    PatientUpdate,
)
from services.assignments import record_doctor_change
from services.deps import get_current_user, require_roles
from services.id_gen import generate_next_id

router = APIRouter(prefix="/patients", tags=["patients"])

STAFF_ALL = (Role.ADMIN, Role.DOCTOR, Role.NURSE)
STAFF_CLINICAL = (Role.ADMIN, Role.DOCTOR)


def _get_patient_or_404(db: Session, patient_id: str) -> models.Patient:
    patient = db.get(models.Patient, patient_id)
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Patient {patient_id} not found.")
    return patient


@router.get("", response_model=list[PatientOut])
def list_patients(
    db: Session = Depends(get_db),
    _user: models.User = Depends(get_current_user),
    search: Optional[str] = Query(None, description="Matches name, id, or condition"),
    status_: Optional[str] = Query(None, alias="status"),
    priority: Optional[Priority] = Query(None),
    doctor_id: Optional[str] = Query(None, alias="doctorId"),
    facility_id: Optional[str] = Query(None, alias="facilityId"),
):
    """Optional query params are additive conveniences for API consumers and
    /docs exploration. The shipped frontend calls this with no params and
    filters client-side, exactly as it did against the old mock data."""
    q = db.query(models.Patient)
    if search:
        like = f"%{search.lower()}%"
        q = q.filter(
            models.Patient.name.ilike(like)
            | models.Patient.id.ilike(like)
            | models.Patient.condition.ilike(like)
        )
    if status_:
        q = q.filter(models.Patient.status == status_)
    if priority:
        q = q.filter(models.Patient.priority == priority)
    if doctor_id:
        q = q.filter(models.Patient.assigned_doctor_id == doctor_id)
    if facility_id:
        q = q.filter(models.Patient.facility_id == facility_id)
    return q.order_by(models.Patient.id).all()


@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    if payload.assigned_doctor_id and not db.get(models.Doctor, payload.assigned_doctor_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="assignedDoctorId not found.")
    if payload.facility_id and not db.get(models.Facility, payload.facility_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="facilityId not found.")
    if payload.diet_plan_id and not db.get(models.DietPlan, payload.diet_plan_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="dietPlanId not found.")

    if user.role == Role.NURSE and any((payload.assigned_doctor_id, payload.facility_id, payload.diet_plan_id)):
        raise HTTPException(403, "Assignment requires an administrator or doctor.")
    patient = models.Patient(
        id=generate_next_id(db, models.Patient, "P", width=3),
        last_update=dt.datetime.utcnow(),
        **payload.model_dump(),
    )
    db.add(patient)
    db.flush()
    if payload.assigned_doctor_id:
        # patient was constructed with the doctor already set, so log it directly
        db.add(
            models.DoctorAssignment(
                id=generate_next_id(db, models.DoctorAssignment, "DA"),
                patient_id=patient.id,
                doctor_id=payload.assigned_doctor_id,
                previous_doctor_id=None,
                assigned_by=user.name,
            )
        )
    if payload.facility_id:
        facility = db.get(models.Facility, payload.facility_id)
        if facility.occupied >= facility.total_capacity:
            raise HTTPException(409, "Facility is at full capacity.")
        facility.occupied += 1
    if payload.diet_plan_id:
        plan = db.get(models.DietPlan, payload.diet_plan_id)
        if plan.patient_id:
            raise HTTPException(409, "Diet plan is already assigned.")
        plan.patient_id = patient.id
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    return _get_patient_or_404(db, patient_id)


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: str,
    payload: PatientUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_ALL)),
):
    patient = _get_patient_or_404(db, patient_id)
    if payload.last_update is not None and payload.last_update != patient.last_update:
        raise HTTPException(409, "Another staff member updated this record. Reopen it before saving.")
    assignments = {"assigned_doctor_id", "facility_id", "diet_plan_id"}
    if any(getattr(payload, key) != getattr(patient, key) for key in assignments):
        raise HTTPException(403 if user.role == Role.NURSE else 409, "Use the assignment actions to change a doctor, facility or diet.")
    for field, value in payload.model_dump(exclude=assignments | {"last_update"}).items():
        setattr(patient, field, value)
    patient.last_update = dt.datetime.utcnow()
    db.commit()
    db.refresh(patient)
    return patient


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(
    patient_id: str,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(Role.ADMIN)),
):
    patient = _get_patient_or_404(db, patient_id)
    if db.query(models.Handover.id).filter_by(patient_id=patient_id).first():
        raise HTTPException(409, "This patient has recorded handovers. Keep their record for the shift history.")
    if patient.facility and patient.facility.occupied > 0:
        patient.facility.occupied -= 1
    db.query(models.DietPlan).filter_by(patient_id=patient_id).update({"patient_id": None})
    db.delete(patient)
    db.commit()
    return None


@router.patch("/{patient_id}/assign-doctor", response_model=PatientOut)
def assign_doctor(
    patient_id: str,
    body: AssignDoctorBody,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_roles(*STAFF_CLINICAL)),
):
    patient = _get_patient_or_404(db, patient_id)
    doctor = db.get(models.Doctor, body.doctor_id)
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found.")
    record_doctor_change(db, patient, doctor.id, user.name)
    patient.assigned_doctor_id = doctor.id
    patient.last_update = dt.datetime.utcnow()
    # Keep open alerts aligned with the current care assignment.
    db.query(models.EmergencyRecord).filter(
        models.EmergencyRecord.patient_id == patient.id,
        models.EmergencyRecord.status != "Resolved",
    ).update({"assigned_doctor_id": doctor.id})
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/{patient_id}/assignment-history", response_model=list[AssignmentHistoryOut])
def assignment_history(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    """Chronological log of every doctor assignment for this patient."""
    patient = _get_patient_or_404(db, patient_id)
    return [
        AssignmentHistoryOut(
            id=h.id,
            patient_id=h.patient_id,
            doctor_id=h.doctor_id,
            doctor_name=h.doctor.name if h.doctor else None,
            previous_doctor_id=h.previous_doctor_id,
            previous_doctor_name=h.previous_doctor.name if h.previous_doctor else None,
            assigned_at=h.assigned_at,
            assigned_by=h.assigned_by,
        )
        for h in patient.assignment_history
    ]


@router.patch("/{patient_id}/assign-facility", response_model=PatientOut)
def assign_facility(
    patient_id: str,
    body: AssignFacilityBody,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(*STAFF_CLINICAL)),
):
    patient = _get_patient_or_404(db, patient_id)
    facility = db.get(models.Facility, body.facility_id)
    if facility is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Facility not found.")
    if facility.occupied >= facility.total_capacity and patient.facility_id != facility.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"{facility.name} is at full capacity ({facility.occupied}/{facility.total_capacity}).",
        )

    previous_facility = db.get(models.Facility, patient.facility_id) if patient.facility_id else None
    if previous_facility and previous_facility.id != facility.id and previous_facility.occupied > 0:
        previous_facility.occupied -= 1
    if patient.facility_id != facility.id:
        facility.occupied += 1

    patient.facility_id = facility.id
    patient.last_update = dt.datetime.utcnow()
    # Keep open alerts aligned with the current care assignment.
    db.query(models.EmergencyRecord).filter(
        models.EmergencyRecord.patient_id == patient.id,
        models.EmergencyRecord.status != "Resolved",
    ).update({"facility_id": facility.id})
    db.commit()
    db.refresh(patient)
    return patient


@router.patch("/{patient_id}/assign-diet", response_model=PatientOut)
def assign_diet(
    patient_id: str,
    body: AssignDietBody,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(*STAFF_CLINICAL)),
):
    patient = _get_patient_or_404(db, patient_id)
    plan = db.get(models.DietPlan, body.diet_plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found.")

    db.query(models.Patient).filter(models.Patient.diet_plan_id == plan.id, models.Patient.id != patient.id).update({"diet_plan_id": None})
    db.query(models.DietPlan).filter(models.DietPlan.patient_id == patient.id, models.DietPlan.id != plan.id).update({"patient_id": None})
    patient.diet_plan_id = plan.id
    plan.patient_id = patient.id
    patient.last_update = dt.datetime.utcnow()
    db.commit()
    db.refresh(patient)
    return patient

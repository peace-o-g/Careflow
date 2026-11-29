"""
Doctor directory endpoints.

    GET  /api/doctors
    POST /api/doctors        (Admin only — not currently called by the UI,
                              provided for API completeness / spec coverage)
    GET  /api/doctors/{id}
    PUT  /api/doctors/{id}   (Admin, Doctor)
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Role
from schemas import DoctorCreate, DoctorOut, DoctorUpdate
from services.deps import get_current_user, require_roles
from services.id_gen import generate_next_id

router = APIRouter(prefix="/doctors", tags=["doctors"])


def _with_patient_count(db: Session, doctor: models.Doctor) -> DoctorOut:
    count = (
        db.query(func.count(models.Patient.id))
        .filter(models.Patient.assigned_doctor_id == doctor.id)
        .scalar()
        or 0
    )
    return DoctorOut.model_validate(doctor, from_attributes=True).model_copy(
        update={"current_patient_count": count}
    )


@router.get("", response_model=list[DoctorOut])
def list_doctors(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    rows = (db.query(models.Doctor, func.count(models.Patient.id))
            .outerjoin(models.Patient, models.Patient.assigned_doctor_id == models.Doctor.id)
            .group_by(models.Doctor.id).order_by(models.Doctor.id).all())
    return [DoctorOut.model_validate(doctor).model_copy(update={"current_patient_count": count})
            for doctor, count in rows]


@router.post("", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
def create_doctor(
    payload: DoctorCreate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(Role.ADMIN)),
):
    doctor = models.Doctor(id=generate_next_id(db, models.Doctor, "D"), **payload.model_dump())
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return _with_patient_count(db, doctor)


@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(doctor_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    doctor = db.get(models.Doctor, doctor_id)
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found.")
    return _with_patient_count(db, doctor)


@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: str,
    payload: DoctorUpdate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(Role.ADMIN, Role.DOCTOR)),
):
    doctor = db.get(models.Doctor, doctor_id)
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found.")
    for field, value in payload.model_dump().items():
        setattr(doctor, field, value)
    db.commit()
    db.refresh(doctor)
    return _with_patient_count(db, doctor)

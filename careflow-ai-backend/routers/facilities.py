"""
Facility endpoints.

    GET  /api/facilities
    POST /api/facilities       (Admin only)
    GET  /api/facilities/{id}
    PUT  /api/facilities/{id}  (Admin only)

Assigning a facility to a patient lives on the patient route
(PATCH /api/patients/{id}/assign-facility) because that is what the UI does.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Role
from schemas import FacilityCreate, FacilityOut, FacilityUpdate
from services.deps import get_current_user, require_roles
from services.id_gen import generate_next_id

router = APIRouter(prefix="/facilities", tags=["facilities"])


@router.get("", response_model=list[FacilityOut])
def list_facilities(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    return db.query(models.Facility).order_by(models.Facility.id).all()


@router.post("", response_model=FacilityOut, status_code=status.HTTP_201_CREATED)
def create_facility(
    payload: FacilityCreate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(Role.ADMIN)),
):
    facility = models.Facility(id=generate_next_id(db, models.Facility, "F"), **payload.model_dump())
    db.add(facility)
    db.commit()
    db.refresh(facility)
    return facility


@router.get("/{facility_id}", response_model=FacilityOut)
def get_facility(
    facility_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    facility = db.get(models.Facility, facility_id)
    if facility is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Facility not found.")
    return facility


@router.put("/{facility_id}", response_model=FacilityOut)
def update_facility(
    facility_id: str,
    payload: FacilityUpdate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(Role.ADMIN)),
):
    facility = db.get(models.Facility, facility_id)
    if facility is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Facility not found.")
    for field, value in payload.model_dump().items():
        setattr(facility, field, value)
    db.commit()
    db.refresh(facility)
    return facility

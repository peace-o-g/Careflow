"""
Diet plan endpoints.

Diet plans are stored as entered by authorized clinical staff (Admin /
Doctor). The backend never generates, suggests, or modifies dietary content
on its own.

    GET  /api/diet-plans
    POST /api/diet-plans
    GET  /api/diet-plans/{id}
    PUT  /api/diet-plans/{id}
"""
from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Role
from schemas import DietPlanCreate, DietPlanOut, DietPlanUpdate, MealPlan
from services.deps import get_current_user, require_roles
from services.id_gen import generate_next_id

router = APIRouter(prefix="/diet-plans", tags=["diet-plans"])

CLINICAL = (Role.ADMIN, Role.DOCTOR)


def _to_out(plan: models.DietPlan) -> DietPlanOut:
    return DietPlanOut(
        id=plan.id,
        name=plan.name,
        patient_id=plan.patient_id,
        dietary_restrictions=plan.dietary_restrictions,
        meals=MealPlan(
            breakfast=plan.breakfast, lunch=plan.lunch, dinner=plan.dinner, snacks=plan.snacks
        ),
        notes=plan.notes,
        adherence_percent=plan.adherence_percent,
        created_date=plan.created_date,
    )


def _check_patient_exists(db: Session, patient_id: str | None) -> None:
    if patient_id and db.get(models.Patient, patient_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="patientId not found.")


@router.get("", response_model=list[DietPlanOut])
def list_diet_plans(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    return [_to_out(p) for p in db.query(models.DietPlan).order_by(models.DietPlan.id).all()]


@router.post("", response_model=DietPlanOut, status_code=status.HTTP_201_CREATED)
def create_diet_plan(
    payload: DietPlanCreate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(*CLINICAL)),
):
    _check_patient_exists(db, payload.patient_id)
    plan = models.DietPlan(
        id=generate_next_id(db, models.DietPlan, "DP"),
        name=payload.name,
        patient_id=payload.patient_id,
        dietary_restrictions=payload.dietary_restrictions,
        breakfast=payload.meals.breakfast,
        lunch=payload.meals.lunch,
        dinner=payload.meals.dinner,
        snacks=payload.meals.snacks,
        notes=payload.notes,
        adherence_percent=payload.adherence_percent,
        created_date=dt.date.today(),
    )
    db.add(plan)
    if payload.patient_id:
        patient = db.get(models.Patient, payload.patient_id)
        db.flush()
        db.query(models.DietPlan).filter(models.DietPlan.patient_id == patient.id, models.DietPlan.id != plan.id).update({"patient_id": None})
        patient.diet_plan_id = plan.id
    db.commit()
    db.refresh(plan)
    return _to_out(plan)


@router.get("/{plan_id}", response_model=DietPlanOut)
def get_diet_plan(plan_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    plan = db.get(models.DietPlan, plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found.")
    return _to_out(plan)


@router.put("/{plan_id}", response_model=DietPlanOut)
def update_diet_plan(
    plan_id: str,
    payload: DietPlanUpdate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(*CLINICAL)),
):
    plan = db.get(models.DietPlan, plan_id)
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found.")
    _check_patient_exists(db, payload.patient_id)

    plan.name = payload.name
    if plan.patient_id != payload.patient_id:
        db.query(models.Patient).filter_by(diet_plan_id=plan.id).update({"diet_plan_id": None})
        if payload.patient_id:
            db.query(models.DietPlan).filter_by(patient_id=payload.patient_id).update({"patient_id": None})
            db.get(models.Patient, payload.patient_id).diet_plan_id = plan.id
        plan.patient_id = payload.patient_id
    plan.dietary_restrictions = payload.dietary_restrictions
    plan.breakfast = payload.meals.breakfast
    plan.lunch = payload.meals.lunch
    plan.dinner = payload.meals.dinner
    plan.snacks = payload.meals.snacks
    plan.notes = payload.notes
    plan.adherence_percent = payload.adherence_percent
    db.commit()
    db.refresh(plan)
    return _to_out(plan)

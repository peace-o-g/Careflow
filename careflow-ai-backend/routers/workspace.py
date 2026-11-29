"""One authenticated read transaction gives the ward screen a consistent snapshot."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import models
from database import get_db
from routers import diet_plans, doctors, emergencies, facilities, handovers, notifications, progress
from schemas import (CamelBase, DietPlanOut, DoctorOut, EmergencyOut, FacilityOut, NotificationOut,
                     PatientOut, ProgressEntryOut)
from services.deps import get_current_user

router = APIRouter(tags=["workspace"])


class StaffSummary(CamelBase):
    id: str
    name: str
    role: str


class Workspace(CamelBase):
    patients: list[PatientOut]
    doctors: list[DoctorOut]
    facilities: list[FacilityOut]
    diet_plans: list[DietPlanOut]
    progress: list[ProgressEntryOut]
    emergencies: list[EmergencyOut]
    notifications: list[NotificationOut]
    handovers: list[handovers.HandoverOut]
    staff: list[StaffSummary]


@router.get("/workspace", response_model=Workspace)
def snapshot(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return Workspace(
        patients=db.query(models.Patient).order_by(models.Patient.id).all(),
        doctors=doctors.list_doctors(db, user), facilities=facilities.list_facilities(db, user),
        diet_plans=diet_plans.list_diet_plans(db, user), progress=progress.list_all_progress(db, user),
        emergencies=emergencies.list_emergencies(db, user), notifications=notifications.list_notifications(db, user),
        handovers=handovers.list_tasks(db, user), staff=handovers.staff(db, user),
    )

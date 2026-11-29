"""Single-ward shift handover. Only the named recipient can acknowledge."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field
from sqlalchemy import update
from sqlalchemy.orm import Session

from database import get_db
from models import Handover, Patient, User
from schemas import CamelBase, UTCDateTime
from services.deps import get_current_user

router = APIRouter(prefix="/handovers", tags=["handovers"])


class HandoverIn(CamelBase):
    patient_id: str
    owner_id: str
    task: str = Field(min_length=1, max_length=500)
    due_at: UTCDateTime


class HandoverOut(HandoverIn):
    id: int
    created_at: UTCDateTime
    created_by: str
    acknowledged_at: UTCDateTime | None


@router.get("/staff")
def staff(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(User.id, User.name, User.role).filter(User.is_active.is_(True)).order_by(User.name)
    return [dict(id=r.id, name=r.name, role=r.role) for r in rows]


@router.get("", response_model=list[HandoverOut])
def list_tasks(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Handover).order_by(Handover.acknowledged_at.is_not(None), Handover.due_at, Handover.id).all()


@router.post("", response_model=HandoverOut, status_code=201)
def create(payload: HandoverIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    owner = db.get(User, payload.owner_id)
    if not owner or not owner.is_active or not db.get(Patient, payload.patient_id):
        raise HTTPException(422, "Select a current patient and an active staff member.")
    if not payload.task.strip():
        raise HTTPException(422, "Enter a handover task.")
    row = Handover(**payload.model_dump(exclude={"task"}), task=payload.task.strip(), created_by=user.id)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/{task_id}/acknowledge", response_model=HandoverOut)
def acknowledge(task_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = db.get(Handover, task_id)
    if row is None:
        raise HTTPException(404, "Handover task not found.")
    if row.owner_id != user.id:
        raise HTTPException(403, "Only the assigned staff member can acknowledge this task.")
    db.execute(update(Handover).where(Handover.id == task_id, Handover.acknowledged_at.is_(None))
               .values(acknowledged_at=datetime.now(timezone.utc)))
    db.commit()
    db.refresh(row)
    return row

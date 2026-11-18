"""
Notification endpoints.

    GET    /api/notifications
    POST   /api/notifications
    PATCH  /api/notifications/read-all
    PATCH  /api/notifications/{id}/read
    DELETE /api/notifications/{id}
"""
from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from database import get_db
from enums import Role
from schemas import NotificationCreate, NotificationOut, SimpleOk
from services.deps import get_current_user, require_roles
from services.id_gen import generate_next_id

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _get_or_404(db: Session, notification_id: str) -> models.AppNotification:
    note = db.get(models.AppNotification, notification_id)
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    return note


@router.get("", response_model=list[NotificationOut])
def list_notifications(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    return db.query(models.AppNotification).order_by(models.AppNotification.time.desc()).all()


@router.post("", response_model=NotificationOut, status_code=status.HTTP_201_CREATED)
def create_notification(
    payload: NotificationCreate,
    db: Session = Depends(get_db),
    _user: models.User = Depends(require_roles(Role.ADMIN, Role.DOCTOR, Role.NURSE)),
):
    if payload.patient_id and db.get(models.Patient, payload.patient_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="patientId not found.")
    note = models.AppNotification(
        id=generate_next_id(db, models.AppNotification, "N"),
        time=dt.datetime.utcnow(),
        read=False,
        **payload.model_dump(),
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


# Fixed path first so "read-all" is never captured by "/{notification_id}/read".
@router.patch("/read-all", response_model=SimpleOk)
def mark_all_read(db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)):
    db.query(models.AppNotification).update({models.AppNotification.read: True})
    db.commit()
    return SimpleOk()


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_read(
    notification_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    note = _get_or_404(db, notification_id)
    note.read = True
    db.commit()
    db.refresh(note)
    return note


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification(
    notification_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    note = _get_or_404(db, notification_id)
    db.delete(note)
    db.commit()
    return None

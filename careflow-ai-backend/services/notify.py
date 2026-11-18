"""
Small helper for persisting notifications from inside other routers.
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy.orm import Session

import models
from enums import NotificationType
from services.id_gen import generate_next_id


def add_notification(
    db: Session,
    type_: NotificationType,
    title: str,
    message: str,
    patient_id: str | None = None,
) -> models.AppNotification:
    note = models.AppNotification(
        id=generate_next_id(db, models.AppNotification, "N"),
        type=type_,
        title=title,
        message=message,
        time=dt.datetime.utcnow(),
        read=False,
        patient_id=patient_id,
    )
    db.add(note)
    return note

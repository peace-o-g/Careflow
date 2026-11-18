"""Doctor-assignment history: one row each time a patient's doctor changes."""
from __future__ import annotations

import datetime as dt

from sqlalchemy.orm import Session

import models
from services.id_gen import generate_next_id


def record_doctor_change(
    db: Session,
    patient: models.Patient,
    new_doctor_id: str | None,
    changed_by: str | None,
) -> bool:
    """Log a change if `new_doctor_id` differs from the patient's current doctor.

    Call BEFORE overwriting patient.assigned_doctor_id. Returns True if logged.
    """
    previous = patient.assigned_doctor_id
    if previous == new_doctor_id:
        return False
    db.add(
        models.DoctorAssignment(
            id=generate_next_id(db, models.DoctorAssignment, "DA"),
            patient_id=patient.id,
            doctor_id=new_doctor_id,
            previous_doctor_id=previous,
            assigned_at=dt.datetime.utcnow(),
            assigned_by=changed_by,
        )
    )
    db.flush()  # make the new id visible to the next generate_next_id call
    return True

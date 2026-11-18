"""
Deterministic WORKFLOW assessment — a server-side port of the frontend's
original src/services/aiSupport.ts, with identical logic and wording, so the
"AI-Assisted Patient Support" panel behaves the same now that it is served by
the backend.

This is plain if/else rule logic, NOT machine learning, and it does not
diagnose, prescribe, or claim clinical accuracy. It only turns data already on
the patient record (status, priority, attention flag, charted readings) into a
suggested workflow action for staff to review.

(As in the original, every charted reading counts, including older ones.)
"""
from __future__ import annotations

import datetime as dt
from typing import Iterable

import models
from enums import PatientStatus, Priority, ProgressEntryStatus


def generate_workflow_assessment(
    patient: models.Patient, progress: Iterable[models.ProgressEntry]
) -> dict:
    entries = list(progress)
    concerning = sum(1 for p in entries if p.status == ProgressEntryStatus.CONCERNING)
    watch = sum(1 for p in entries if p.status == ProgressEntryStatus.WATCH)

    requires_follow_up = False
    recommend_facility_review = False

    if (
        patient.status == PatientStatus.CRITICAL
        or patient.priority == Priority.CRITICAL
        or concerning >= 2
    ):
        priority = Priority.CRITICAL
        reason = (
            "Recent patient updates and vital-sign entries indicate the patient is critical "
            "or has multiple concerning readings. Immediate staff review is recommended."
        )
        monitoring = "Every 15–30 minutes"
        window = "Within 1 hour"
        recommend_facility_review = True
        requires_follow_up = True
    elif patient.priority == Priority.HIGH or concerning == 1 or patient.requires_attention:
        priority = Priority.HIGH
        reason = "Recent patient updates indicate that healthcare staff should review the patient's status."
        monitoring = "Every 1–2 hours"
        window = "Within 2 hours"
        recommend_facility_review = patient.status != PatientStatus.STABLE
        requires_follow_up = True
    elif patient.priority == Priority.MEDIUM or watch >= 1:
        priority = Priority.MEDIUM
        reason = "Some readings are outside the ideal range but do not indicate an urgent issue."
        monitoring = "Every 4 hours"
        window = "Within 12 hours"
        requires_follow_up = True
    else:
        priority = Priority.LOW
        reason = "Vitals and status are stable based on the most recent entries on file."
        monitoring = "Every 8 hours (routine)"
        window = "Within 24 hours"

    action = {
        Priority.CRITICAL: "Notify assigned healthcare professional immediately and confirm facility suitability.",
        Priority.HIGH: "Notify assigned healthcare professional.",
        Priority.MEDIUM: "Flag for the next scheduled clinical review.",
        Priority.LOW: "Continue routine monitoring — no staff action required at this time.",
    }[priority]

    return {
        "patient_id": patient.id,
        "priority": priority,
        "requires_follow_up": requires_follow_up,
        "reason": reason,
        "recommended_action": action,
        "monitoring_frequency": monitoring,
        "follow_up_window": window,
        "recommend_facility_review": recommend_facility_review,
        "generated_at": dt.datetime.utcnow(),
    }

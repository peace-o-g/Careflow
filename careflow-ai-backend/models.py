"""
SQLAlchemy ORM models.

Every model mirrors a TypeScript interface in the frontend's
src/types/index.ts as closely as SQL allows. Field names here are
snake_case (Python/SQL convention); schemas.py maps them to the frontend's
camelCase field names via Pydantic alias generators, so nothing on the
frontend needs to change its naming convention.
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import Boolean, Date, DateTime, Enum as SAEnum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base
from enums import (
    DoctorAvailability,
    EmergencySeverity,
    EmergencyStatus,
    FacilityType,
    Gender,
    NotificationType,
    PatientStatus,
    Priority,
    ProgressEntryStatus,
    ProgressParameter,
    Role,
    StaffStatus,
    sa_enum_values,
)


def _enum_column(enum_cls, **kwargs):
    return mapped_column(
        SAEnum(enum_cls, values_callable=sa_enum_values, native_enum=False, length=32),
        **kwargs,
    )


class User(Base):
    """Login account. Separate from Doctor profiles — a User with role
    'Doctor' is who logs in; Doctor rows are the clinical directory shown on
    the Doctors page. A doctor's login account MAY reference a Doctor row via
    doctor_profile_id, but does not have to (Admin/Nurse accounts never do).
    """

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[Role] = _enum_column(Role, nullable=False)
    doctor_profile_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("doctors.id"), nullable=True
    )
    created_at: Mapped[dt.datetime] = mapped_column(DateTime, default=dt.datetime.utcnow)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Doctor(Base):
    __tablename__ = "doctors"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    specialization: Mapped[str] = mapped_column(String(120), nullable=False)
    department: Mapped[str] = mapped_column(String(120), nullable=False)
    availability: Mapped[DoctorAvailability] = _enum_column(DoctorAvailability, nullable=False)
    contact_phone: Mapped[str] = mapped_column(String(40), nullable=False)
    contact_email: Mapped[str] = mapped_column(String(180), nullable=False)
    status: Mapped[StaffStatus] = _enum_column(StaffStatus, default=StaffStatus.ACTIVE, nullable=False)

    patients: Mapped[list["Patient"]] = relationship(
        "Patient", back_populates="assigned_doctor", foreign_keys="Patient.assigned_doctor_id"
    )


class Facility(Base):
    __tablename__ = "facilities"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    type: Mapped[FacilityType] = _enum_column(FacilityType, nullable=False)
    total_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    occupied: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    patients: Mapped[list["Patient"]] = relationship(
        "Patient", back_populates="facility", foreign_keys="Patient.facility_id"
    )


class DietPlan(Base):
    __tablename__ = "diet_plans"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    patient_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("patients.id"), nullable=True
    )
    dietary_restrictions: Mapped[str] = mapped_column(Text, default="")
    breakfast: Mapped[str] = mapped_column(Text, default="")
    lunch: Mapped[str] = mapped_column(Text, default="")
    dinner: Mapped[str] = mapped_column(Text, default="")
    snacks: Mapped[str] = mapped_column(Text, default="")
    notes: Mapped[str] = mapped_column(Text, default="")
    adherence_percent: Mapped[int] = mapped_column(Integer, default=0)
    created_date: Mapped[dt.date] = mapped_column(Date, default=dt.date.today)

    patient: Mapped["Patient | None"] = relationship(
        "Patient", foreign_keys=[patient_id]
    )


class Patient(Base):
    __tablename__ = "patients"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    gender: Mapped[Gender] = _enum_column(Gender, nullable=False)
    phone: Mapped[str] = mapped_column(String(40), nullable=False)
    email: Mapped[str] = mapped_column(String(180), nullable=False)
    address: Mapped[str] = mapped_column(Text, default="")
    medical_history: Mapped[str] = mapped_column(Text, default="")
    condition: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[PatientStatus] = _enum_column(PatientStatus, nullable=False)
    priority: Mapped[Priority] = _enum_column(Priority, nullable=False)
    admission_date: Mapped[dt.date] = mapped_column(Date, nullable=False)

    assigned_doctor_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("doctors.id"), nullable=True
    )
    facility_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("facilities.id"), nullable=True
    )
    diet_plan_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("diet_plans.id", use_alter=True, name="fk_patient_diet_plan"), nullable=True
    )

    progress_percent: Mapped[int] = mapped_column(Integer, default=0)
    requires_attention: Mapped[bool] = mapped_column(Boolean, default=False)
    last_update: Mapped[dt.datetime] = mapped_column(DateTime, default=dt.datetime.utcnow)
    next_follow_up: Mapped[dt.datetime | None] = mapped_column(DateTime, nullable=True)

    assigned_doctor: Mapped["Doctor | None"] = relationship(
        "Doctor", back_populates="patients", foreign_keys=[assigned_doctor_id]
    )
    facility: Mapped["Facility | None"] = relationship(
        "Facility", back_populates="patients", foreign_keys=[facility_id]
    )
    diet_plan_ref: Mapped["DietPlan | None"] = relationship(
        "DietPlan", foreign_keys=[diet_plan_id]
    )
    progress_entries: Mapped[list["ProgressEntry"]] = relationship(
        "ProgressEntry", back_populates="patient", cascade="all, delete-orphan"
    )
    emergencies: Mapped[list["EmergencyRecord"]] = relationship(
        "EmergencyRecord", back_populates="patient", cascade="all, delete-orphan"
    )
    notifications: Mapped[list["AppNotification"]] = relationship(
        "AppNotification", back_populates="patient"
    )
    assignment_history: Mapped[list["DoctorAssignment"]] = relationship(
        "DoctorAssignment",
        back_populates="patient",
        cascade="all, delete-orphan",
        order_by="DoctorAssignment.assigned_at",
    )


class ProgressEntry(Base):
    __tablename__ = "progress_entries"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    patient_id: Mapped[str] = mapped_column(String(16), ForeignKey("patients.id"), nullable=False)
    date: Mapped[dt.datetime] = mapped_column(DateTime, nullable=False)
    parameter: Mapped[ProgressParameter] = _enum_column(ProgressParameter, nullable=False)
    value: Mapped[str] = mapped_column(String(60), nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[ProgressEntryStatus] = _enum_column(ProgressEntryStatus, nullable=False)

    patient: Mapped["Patient"] = relationship("Patient", back_populates="progress_entries")


class EmergencyRecord(Base):
    __tablename__ = "emergencies"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    patient_id: Mapped[str] = mapped_column(String(16), ForeignKey("patients.id"), nullable=False)
    severity: Mapped[EmergencySeverity] = _enum_column(EmergencySeverity, nullable=False)
    trigger: Mapped[str] = mapped_column(Text, default="")
    reason: Mapped[str] = mapped_column(Text, default="")
    time: Mapped[dt.datetime] = mapped_column(DateTime, default=dt.datetime.utcnow)
    assigned_doctor_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("doctors.id"), nullable=True
    )
    facility_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("facilities.id"), nullable=True
    )
    notes: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[EmergencyStatus] = _enum_column(
        EmergencyStatus, default=EmergencyStatus.ACTIVE, nullable=False
    )

    # Audit trail (not shown by the current UI; returned as optional extra
    # fields so staff actions are traceable).
    created_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    acknowledged_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    acknowledged_at: Mapped[dt.datetime | None] = mapped_column(DateTime, nullable=True)
    escalated_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    escalated_at: Mapped[dt.datetime | None] = mapped_column(DateTime, nullable=True)
    resolved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    resolved_at: Mapped[dt.datetime | None] = mapped_column(DateTime, nullable=True)

    patient: Mapped["Patient"] = relationship("Patient", back_populates="emergencies")


class AppNotification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    type: Mapped[NotificationType] = _enum_column(NotificationType, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(Text, default="")
    time: Mapped[dt.datetime] = mapped_column(DateTime, default=dt.datetime.utcnow)
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    patient_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("patients.id"), nullable=True
    )

    patient: Mapped["Patient | None"] = relationship("Patient", back_populates="notifications")


class DoctorAssignment(Base):
    """Append-only log: every time a patient's responsible doctor changes."""

    __tablename__ = "doctor_assignments"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    patient_id: Mapped[str] = mapped_column(String(16), ForeignKey("patients.id"), nullable=False)
    doctor_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("doctors.id"), nullable=True
    )  # NULL = doctor was removed / unassigned
    previous_doctor_id: Mapped[str | None] = mapped_column(
        String(16), ForeignKey("doctors.id"), nullable=True
    )
    assigned_at: Mapped[dt.datetime] = mapped_column(DateTime, default=dt.datetime.utcnow)
    assigned_by: Mapped[str | None] = mapped_column(String(120), nullable=True)

    patient: Mapped["Patient"] = relationship("Patient", back_populates="assignment_history")
    doctor: Mapped["Doctor | None"] = relationship("Doctor", foreign_keys=[doctor_id])
    previous_doctor: Mapped["Doctor | None"] = relationship("Doctor", foreign_keys=[previous_doctor_id])


class Handover(Base):
    __tablename__ = "handovers"
    id: Mapped[int] = mapped_column(primary_key=True)
    patient_id: Mapped[str] = mapped_column(ForeignKey("patients.id"), index=True)
    task: Mapped[str] = mapped_column(String(500))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    due_at: Mapped[dt.datetime] = mapped_column(DateTime)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime, default=dt.datetime.utcnow)
    acknowledged_at: Mapped[dt.datetime | None] = mapped_column(DateTime, nullable=True)


class RevokedSession(Base):
    __tablename__ = "revoked_sessions"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    expires_at: Mapped[int] = mapped_column(Integer, index=True)

"""
Shared enums — the single source of truth for every "closed" string field.

These values are copied character-for-character from the frontend's
src/types/index.ts so that API responses need zero translation on the React
side. If you ever add a new status/role/etc., add it here AND in
src/types/index.ts at the same time.
"""
from __future__ import annotations

import enum


class Role(str, enum.Enum):
    ADMIN = "Admin"
    DOCTOR = "Doctor"
    NURSE = "Nurse"


class Gender(str, enum.Enum):
    MALE = "Male"
    FEMALE = "Female"
    OTHER = "Other"


class Priority(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class PatientStatus(str, enum.Enum):
    STABLE = "Stable"
    UNDER_OBSERVATION = "Under Observation"
    CRITICAL = "Critical"
    RECOVERING = "Recovering"
    DISCHARGED = "Discharged"


class DoctorAvailability(str, enum.Enum):
    AVAILABLE = "Available"
    IN_SURGERY = "In Surgery"
    ON_LEAVE = "On Leave"
    OFF_DUTY = "Off Duty"


class StaffStatus(str, enum.Enum):
    ACTIVE = "Active"
    INACTIVE = "Inactive"


class FacilityType(str, enum.Enum):
    ICU = "ICU"
    GENERAL_WARD = "General Ward"
    EMERGENCY = "Emergency"
    PRIVATE_ROOM = "Private Room"
    OBSERVATION_UNIT = "Observation Unit"


class ProgressParameter(str, enum.Enum):
    HEART_RATE = "Heart Rate"
    TEMPERATURE = "Temperature"
    BLOOD_PRESSURE = "Blood Pressure"
    OXYGEN_SATURATION = "Oxygen Saturation"


class ProgressEntryStatus(str, enum.Enum):
    NORMAL = "Normal"
    WATCH = "Watch"
    CONCERNING = "Concerning"


class EmergencySeverity(str, enum.Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"


class EmergencyStatus(str, enum.Enum):
    ACTIVE = "Active"
    BEING_HANDLED = "Being Handled"
    RESOLVED = "Resolved"


class NotificationType(str, enum.Enum):
    EMERGENCY_ALERT = "Emergency Alert"
    DOCTOR_ASSIGNMENT = "Doctor Assignment"
    FOLLOW_UP_REMINDER = "Follow-up Reminder"
    PROGRESS_UPDATE = "Progress Update"
    FACILITY_AVAILABILITY = "Facility Availability"


def sa_enum_values(enum_cls):
    """Helper so SQLAlchemy stores the human-readable .value, not .name."""
    return [member.value for member in enum_cls]

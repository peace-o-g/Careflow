"""
Pydantic schemas — the request/response contract the frontend talks to.

Field names use the frontend's camelCase convention (via `CamelBase`'s
alias generator) so React code gets `patient.assignedDoctorId` etc. exactly
like it did with the old mock data, with zero mapping required on that side.
Internally, every schema's Python attribute name stays snake_case to match
the SQLAlchemy model it wraps.
"""
from __future__ import annotations

import datetime as dt
from typing import Annotated, Optional

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    PlainSerializer,
    field_validator,
)
from pydantic.alias_generators import to_camel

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
)

PHONE_PATTERN = r"^[+\d][\d\s\-]{7,15}$"


def _to_naive_utc(value: dt.datetime) -> dt.datetime:
    """Incoming timestamps (e.g. the browser's '...Z') are converted to UTC and
    stored naive, so the database holds one consistent convention."""
    if value.tzinfo is not None:
        value = value.astimezone(dt.timezone.utc).replace(tzinfo=None)
    return value


def _to_utc_iso(value: dt.datetime) -> str:
    """Outgoing timestamps always carry an explicit UTC marker ('Z'), so the
    browser converts them to the viewer's local time correctly."""
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    else:
        value = value.astimezone(dt.timezone.utc)
    return value.isoformat().replace("+00:00", "Z")


UTCDateTime = Annotated[
    dt.datetime,
    AfterValidator(_to_naive_utc),
    PlainSerializer(_to_utc_iso, return_type=str, when_used="json"),
]


class CamelBase(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
class LoginRequest(CamelBase):
    email: EmailStr
    password: str = Field(min_length=1)
    role: Role


class AuthUserOut(CamelBase):
    id: str
    name: str
    email: str
    role: Role
    avatar_initials: str


class TokenResponse(CamelBase):
    token: str
    token_type: str = "bearer"
    user: AuthUserOut


class RegisterUserRequest(CamelBase):
    """Admin-only: create a new staff login account."""

    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6)
    role: Role
    doctor_profile_id: Optional[str] = None


# ---------------------------------------------------------------------------
# Doctor
# ---------------------------------------------------------------------------
class DoctorBase(CamelBase):
    name: str = Field(min_length=1, max_length=120)
    specialization: str = Field(min_length=1, max_length=120)
    department: str = Field(min_length=1, max_length=120)
    availability: DoctorAvailability
    contact_phone: str = Field(pattern=PHONE_PATTERN)
    contact_email: EmailStr
    status: StaffStatus = StaffStatus.ACTIVE


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(DoctorBase):
    pass


class DoctorOut(DoctorBase):
    id: str
    current_patient_count: int = 0


# ---------------------------------------------------------------------------
# Facility
# ---------------------------------------------------------------------------
class FacilityBase(CamelBase):
    name: str = Field(min_length=1, max_length=160)
    type: FacilityType
    total_capacity: int = Field(gt=0, le=1000)
    occupied: int = Field(ge=0, le=1000)

    @field_validator("occupied")
    @classmethod
    def occupied_not_over_capacity(cls, v, info):
        total = info.data.get("total_capacity")
        if total is not None and v > total:
            raise ValueError("occupied cannot exceed totalCapacity")
        return v


class FacilityCreate(FacilityBase):
    pass


class FacilityUpdate(FacilityBase):
    pass


class FacilityOut(FacilityBase):
    id: str


# ---------------------------------------------------------------------------
# Diet plan
# ---------------------------------------------------------------------------
class MealPlan(CamelBase):
    breakfast: str = ""
    lunch: str = ""
    dinner: str = ""
    snacks: str = ""


class DietPlanBase(CamelBase):
    name: str = Field(min_length=1, max_length=160)
    patient_id: Optional[str] = None
    dietary_restrictions: str = ""
    meals: MealPlan
    notes: str = ""


class DietPlanCreate(DietPlanBase):
    adherence_percent: int = Field(default=0, ge=0, le=100)


class DietPlanUpdate(DietPlanBase):
    adherence_percent: int = Field(ge=0, le=100)


class DietPlanOut(DietPlanBase):
    id: str
    adherence_percent: int
    created_date: dt.date


class AssignDietBody(CamelBase):
    diet_plan_id: str


# ---------------------------------------------------------------------------
# Patient
# ---------------------------------------------------------------------------
class PatientBase(CamelBase):
    name: str = Field(min_length=1, max_length=160)
    age: int = Field(gt=0, le=130)
    gender: Gender
    phone: str = Field(pattern=PHONE_PATTERN)
    email: EmailStr
    address: str = ""
    medical_history: str = ""
    condition: str = Field(min_length=1)
    status: PatientStatus
    priority: Priority
    admission_date: dt.date
    assigned_doctor_id: Optional[str] = None
    facility_id: Optional[str] = None
    diet_plan_id: Optional[str] = None
    progress_percent: int = Field(default=0, ge=0, le=100)
    requires_attention: bool = False
    next_follow_up: Optional[UTCDateTime] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(PatientBase):
    last_update: Optional[UTCDateTime] = None


class PatientOut(PatientBase):
    id: str
    last_update: UTCDateTime


class AssignmentHistoryOut(CamelBase):
    id: str
    patient_id: str
    doctor_id: Optional[str] = None
    doctor_name: Optional[str] = None
    previous_doctor_id: Optional[str] = None
    previous_doctor_name: Optional[str] = None
    assigned_at: UTCDateTime
    assigned_by: Optional[str] = None


class AssignDoctorBody(CamelBase):
    doctor_id: str


class AssignFacilityBody(CamelBase):
    facility_id: str


# ---------------------------------------------------------------------------
# Progress
# ---------------------------------------------------------------------------
class ProgressEntryBase(CamelBase):
    patient_id: str
    date: UTCDateTime
    parameter: ProgressParameter
    value: str = Field(min_length=1, max_length=60)
    notes: str = ""
    status: ProgressEntryStatus


class ProgressEntryCreate(ProgressEntryBase):
    pass


class ProgressEntryForPatient(CamelBase):
    """Body for POST /patients/{id}/progress — patientId comes from the URL."""

    date: UTCDateTime
    parameter: ProgressParameter
    value: str = Field(min_length=1, max_length=60)
    notes: str = ""
    status: ProgressEntryStatus


class ProgressEntryOut(ProgressEntryBase):
    id: str


# ---------------------------------------------------------------------------
# Emergency
# ---------------------------------------------------------------------------
class EmergencyBase(CamelBase):
    patient_id: str
    severity: EmergencySeverity
    trigger: str = ""
    reason: str = Field(min_length=1)
    assigned_doctor_id: Optional[str] = None
    facility_id: Optional[str] = None
    notes: str = ""


class EmergencyCreate(EmergencyBase):
    # Optional so a bare-minimum client payload still works; the server
    # stamps these when omitted. Included so the exact object the existing
    # frontend already sends (time + status included) is also accepted
    # unchanged.
    time: Optional[UTCDateTime] = None
    status: Optional[EmergencyStatus] = None


class EmergencyOut(EmergencyBase):
    id: str
    time: UTCDateTime
    status: EmergencyStatus
    # Audit fields — optional extras beyond the frontend's EmergencyRecord type.
    created_by: Optional[str] = None
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[UTCDateTime] = None
    escalated_by: Optional[str] = None
    escalated_at: Optional[UTCDateTime] = None
    resolved_by: Optional[str] = None
    resolved_at: Optional[UTCDateTime] = None


class RuleSuggestionOut(CamelBase):
    rule_id: str
    description: str
    suggested_severity: EmergencySeverity
    observed_value: str
    clinically_reviewed: bool
    disclaimer: str


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------
class NotificationBase(CamelBase):
    type: NotificationType
    title: str = Field(min_length=1, max_length=200)
    message: str = ""
    patient_id: Optional[str] = None


class NotificationCreate(NotificationBase):
    pass


class NotificationOut(NotificationBase):
    id: str
    time: UTCDateTime
    read: bool


# ---------------------------------------------------------------------------
# AI
# ---------------------------------------------------------------------------
class AIWorkflowAssessmentOut(CamelBase):
    patient_id: str
    priority: Priority
    requires_follow_up: bool
    reason: str
    recommended_action: str
    monitoring_frequency: str
    follow_up_window: str
    recommend_facility_review: bool
    generated_at: UTCDateTime


class AIRiskPredictionOut(CamelBase):
    """Experimental ML output — see ai/README.md. NOT used to auto-create
    or auto-resolve emergencies; informational only."""

    patient_id: str
    predicted_risk_label: str
    risk_probabilities: dict[str, float]
    features_used: dict[str, float]
    missing_parameters: list[str]
    model_version: str
    is_experimental: bool = True
    trained_on_synthetic_data: bool = True
    disclaimer: str = (
        "Experimental ML signal trained on synthetic data for demonstration "
        "purposes only. Not clinically validated. Must not be used as the "
        "sole basis for any clinical or emergency decision."
    )
    generated_at: UTCDateTime


class SimpleOk(CamelBase):
    ok: bool = True


class IdOnly(CamelBase):
    id: str

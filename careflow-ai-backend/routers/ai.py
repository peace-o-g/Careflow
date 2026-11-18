"""
AI endpoints.

    GET /api/ai/workflow-assessment/{patient_id}   deterministic workflow rules (what the UI panel shows)
    GET /api/ai/risk-prediction/{patient_id}       EXPERIMENTAL scikit-learn risk band (informational only)
    GET /api/ai/model-info                         how the experimental model was trained + its metrics/limitations

Neither endpoint diagnoses, prescribes, or creates/resolves alerts.
"""
from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
from ai.risk_model import InsufficientDataError, ModelNotTrainedError, model_info, predict_risk
from database import get_db
from schemas import AIRiskPredictionOut, AIWorkflowAssessmentOut
from services.deps import get_current_user
from services.workflow_rules import generate_workflow_assessment

router = APIRouter(prefix="/ai", tags=["ai (decision support)"])


def _patient_or_404(db: Session, patient_id: str) -> models.Patient:
    patient = db.get(models.Patient, patient_id)
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
    return patient


@router.get("/workflow-assessment/{patient_id}", response_model=AIWorkflowAssessmentOut)
def workflow_assessment(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    """Rule-based workflow decision support. Not ML, not a diagnosis."""
    patient = _patient_or_404(db, patient_id)
    entries = (
        db.query(models.ProgressEntry).filter(models.ProgressEntry.patient_id == patient_id).all()
    )
    return generate_workflow_assessment(patient, entries)


@router.get(
    "/risk-prediction/{patient_id}",
    response_model=AIRiskPredictionOut,
    summary="[EXPERIMENTAL] ML risk band — synthetic training data, not clinically validated",
)
def risk_prediction(
    patient_id: str, db: Session = Depends(get_db), _user: models.User = Depends(get_current_user)
):
    """**Experimental.** Predicts a Low/Medium/High risk band from age and the
    latest charted vitals using a scikit-learn model trained on a *synthetic*
    development dataset. Informational only: it never raises or resolves an
    emergency and must not be the sole basis for any clinical decision."""
    patient = _patient_or_404(db, patient_id)
    entries = (
        db.query(models.ProgressEntry).filter(models.ProgressEntry.patient_id == patient_id).all()
    )
    try:
        result = predict_risk(patient.age, entries)
    except ModelNotTrainedError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except InsufficientDataError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    return AIRiskPredictionOut(
        patient_id=patient_id,
        predicted_risk_label=result["label"],
        risk_probabilities=result["probabilities"],
        features_used=result["features_used"],
        missing_parameters=result["missing_parameters"],
        model_version=result["model_version"],
        trained_on_synthetic_data=result["trained_on_synthetic"],
        generated_at=dt.datetime.utcnow(),
    )


@router.get("/model-info")
def get_model_info(_user: models.User = Depends(get_current_user)):
    """Training provenance, metrics computed by the training run, and limitations."""
    try:
        return model_info()
    except ModelNotTrainedError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

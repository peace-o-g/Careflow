"""
Runtime prediction for the EXPERIMENTAL patient-risk model.

Informational only. Output is never used to create, escalate or resolve an
emergency, and must not be the sole basis for a clinical decision.
"""
from __future__ import annotations

import json
from typing import Any, Iterable

import joblib
import pandas as pd

from ai.dataset import FEATURES
from ai.paths import artifact_dir
from services.vitals import first_number, parse_blood_pressure

MIN_PARAMETERS_REQUIRED = 2  # of: Heart Rate, Temperature, Blood Pressure, Oxygen Saturation
ALL_PARAMETERS = ["Heart Rate", "Temperature", "Blood Pressure", "Oxygen Saturation"]


class ModelNotTrainedError(RuntimeError):
    pass


class InsufficientDataError(ValueError):
    pass


_cache: dict[str, Any] = {"key": None, "model": None, "metrics": None}


def _load() -> tuple[Any, dict]:
    d = artifact_dir()
    model_path, metrics_path = d / "risk_model.joblib", d / "metrics.json"
    if not model_path.exists() or not metrics_path.exists():
        raise ModelNotTrainedError(
            "No trained risk model found. Train one with:  python -m ai.train"
        )
    key = f"{model_path}:{model_path.stat().st_mtime_ns}"
    if _cache["key"] != key:
        _cache["model"] = joblib.load(model_path)
        _cache["metrics"] = json.loads(metrics_path.read_text(encoding="utf-8"))
        _cache["key"] = key
    return _cache["model"], _cache["metrics"]


def model_info() -> dict:
    return _load()[1]


def build_features(age: int, entries: Iterable[Any]) -> tuple[dict[str, float], list[str]]:
    """Latest reading per vital -> model features. Returns (features, missing parameter names)."""
    latest: dict[str, Any] = {}
    for e in sorted(entries, key=lambda x: x.date):
        latest[e.parameter.value] = e

    feats: dict[str, float] = {"age": float(age)}
    missing: list[str] = []

    def val(param: str):
        e = latest.get(param)
        return e.value if e is not None else None

    hr = first_number(val("Heart Rate") or "")
    if hr is not None:
        feats["heart_rate"] = hr
    else:
        missing.append("Heart Rate")

    temp = first_number(val("Temperature") or "")
    if temp is not None:
        feats["temperature_c"] = temp
    else:
        missing.append("Temperature")

    bp = parse_blood_pressure(val("Blood Pressure") or "")
    if bp is not None:
        feats["systolic_bp"], feats["diastolic_bp"] = bp
    else:
        missing.append("Blood Pressure")

    spo2 = first_number(val("Oxygen Saturation") or "")
    if spo2 is not None:
        feats["spo2"] = spo2
    else:
        missing.append("Oxygen Saturation")

    return feats, missing


def predict_risk(age: int, entries: Iterable[Any]) -> dict:
    model, metrics = _load()
    feats, missing = build_features(age, list(entries))

    available = len(ALL_PARAMETERS) - len(missing)
    if available < MIN_PARAMETERS_REQUIRED:
        raise InsufficientDataError(
            f"Only {available} of {len(ALL_PARAMETERS)} vital-sign parameters recorded "
            f"(missing: {', '.join(missing)}). At least {MIN_PARAMETERS_REQUIRED} are needed."
        )

    row = pd.DataFrame([{f: feats.get(f, float("nan")) for f in FEATURES}])
    proba = model.predict_proba(row)[0]
    classes = [str(c) for c in model.classes_]
    probs = {c: round(float(p), 4) for c, p in zip(classes, proba)}
    label = max(probs, key=probs.get)
    return {
        "label": label,
        "probabilities": probs,
        "features_used": feats,
        "missing_parameters": missing,
        "model_version": metrics.get("model_version", "unknown"),
        "trained_on_synthetic": str(metrics.get("data_description", "")).startswith("Synthetic"),
    }

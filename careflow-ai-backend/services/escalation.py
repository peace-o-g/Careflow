"""
Config-driven alert *suggestions*.

Rules live in escalation_rules.json (path overridable with the
ESCALATION_RULES_PATH env var) so they can be reviewed and changed by
clinical staff without touching code. The engine only reports which rules the
patient's most recent reading of each vital trips. It never creates,
escalates or resolves an emergency by itself — a human does that.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

import models
from enums import EmergencySeverity
from services.vitals import first_number, parse_blood_pressure

DEFAULT_RULES_PATH = Path(__file__).resolve().parent.parent / "escalation_rules.json"

DISCLAIMER = (
    "Rule-based suggestion for staff review only. Thresholds are configurable "
    "placeholders unless clinically_reviewed is true. Not a diagnosis."
)


def load_rules() -> list[dict]:
    path = Path(os.getenv("ESCALATION_RULES_PATH", str(DEFAULT_RULES_PATH)))
    with open(path, encoding="utf-8") as fh:
        return json.load(fh).get("rules", [])


def _compare(value: float, operator: str, threshold: float) -> bool:
    if operator == "lt":
        return value < threshold
    if operator == "gt":
        return value > threshold
    if operator == "lte":
        return value <= threshold
    if operator == "gte":
        return value >= threshold
    raise ValueError(f"Unsupported operator in escalation rules: {operator}")


def latest_by_parameter(entries: list[models.ProgressEntry]) -> dict[str, models.ProgressEntry]:
    latest: dict[str, models.ProgressEntry] = {}
    for e in sorted(entries, key=lambda x: x.date):
        latest[e.parameter.value] = e
    return latest


def evaluate_rules(entries: list[models.ProgressEntry]) -> list[dict]:
    latest = latest_by_parameter(entries)
    suggestions: list[dict] = []
    for rule in load_rules():
        entry = latest.get(rule["parameter"])
        if entry is None:
            continue
        if rule["parameter"] == "Blood Pressure":
            bp = parse_blood_pressure(entry.value)
            if bp is None:
                continue
            value = bp[0] if rule.get("component", "systolic") == "systolic" else bp[1]
        else:
            value = first_number(entry.value)
            if value is None:
                continue
        if _compare(value, rule["operator"], rule["threshold"]):
            suggestions.append(
                {
                    "rule_id": rule["id"],
                    "description": rule["description"],
                    "suggested_severity": EmergencySeverity(rule["suggested_severity"]),
                    "observed_value": entry.value,
                    "clinically_reviewed": bool(rule.get("clinically_reviewed", False)),
                    "disclaimer": DISCLAIMER,
                }
            )
    return suggestions

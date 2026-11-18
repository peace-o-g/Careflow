"""
AI module tests.

IMPORTANT: these verify that the pipeline is wired correctly and leak-free.
They do NOT (and cannot) show clinical validity — the training data is synthetic.
"""
import pandas as pd
import pytest

from ai.dataset import FEATURES, TARGET, generate_synthetic_dataset
from ai.train import build_pipeline, split_data, train_and_evaluate


def test_target_and_workflow_columns_not_in_features():
    for banned in ("risk_band", "priority", "status", "requires_attention"):
        assert banned not in FEATURES


def test_split_is_disjoint_and_stratified():
    df = generate_synthetic_dataset(n_rows=800, seed=1).reset_index(drop=True)
    X_train, X_test, y_train, y_test = split_data(df)
    assert set(X_train.index).isdisjoint(set(X_test.index))
    assert len(X_train) + len(X_test) == len(df)
    overall = df[TARGET].value_counts(normalize=True)
    test_share = y_test.value_counts(normalize=True)
    for cls, share in overall.items():
        assert abs(test_share.get(cls, 0) - share) < 0.05


def test_preprocessing_lives_inside_the_pipeline():
    steps = [name for name, _ in build_pipeline().steps]
    assert steps[:2] == ["impute", "scale"]  # fitted on training data only


def test_metrics_are_computed_and_labelled_experimental():
    df = generate_synthetic_dataset(n_rows=900, seed=3)
    _, metrics = train_and_evaluate(df, random_state=3, data_description="test")
    assert metrics["experimental"] is True
    assert metrics["n_train"] + metrics["n_test"] == metrics["n_rows"]
    assert 0.0 <= metrics["test"]["accuracy"] <= 1.0
    assert metrics["limitations"]


def test_training_is_deterministic_for_a_seed():
    df = generate_synthetic_dataset(n_rows=700, seed=5)
    _, m1 = train_and_evaluate(df, random_state=5)
    _, m2 = train_and_evaluate(df, random_state=5)
    assert m1["test"]["accuracy"] == m2["test"]["accuracy"]


def test_risk_prediction_503_when_model_missing(client, doctor, monkeypatch, tmp_path):
    monkeypatch.setenv("AI_ARTIFACT_DIR", str(tmp_path / "empty"))
    pid = client.get("/api/patients", headers=doctor).json()[0]["id"]
    res = client.get(f"/api/ai/risk-prediction/{pid}", headers=doctor)
    assert res.status_code == 503
    assert "ai.train" in res.json()["detail"]


def test_risk_prediction_is_labelled_experimental(client, doctor, trained_model_dir, monkeypatch):
    monkeypatch.setenv("AI_ARTIFACT_DIR", str(trained_model_dir))
    pid = client.get("/api/patients", headers=doctor).json()[0]["id"]
    # make sure at least 2 vitals exist regardless of seed contents
    for param, value in (("Heart Rate", "88 bpm"), ("Oxygen Saturation", "97%")):
        client.post(
            f"/api/patients/{pid}/progress",
            json={"date": "2099-01-01T00:00:00Z", "parameter": param, "value": value, "status": "Normal"},
            headers=doctor,
        )
    res = client.get(f"/api/ai/risk-prediction/{pid}", headers=doctor)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["isExperimental"] is True
    assert body["trainedOnSyntheticData"] is True
    assert body["predictedRiskLabel"] in {"Low", "Medium", "High"}
    assert abs(sum(body["riskProbabilities"].values()) - 1.0) < 0.01
    assert body["disclaimer"]


def test_risk_prediction_does_not_create_or_change_alerts(client, doctor, trained_model_dir, monkeypatch):
    monkeypatch.setenv("AI_ARTIFACT_DIR", str(trained_model_dir))
    pid = client.get("/api/patients", headers=doctor).json()[0]["id"]
    for param, value in (("Heart Rate", "170 bpm"), ("Oxygen Saturation", "70%")):
        client.post(
            f"/api/patients/{pid}/progress",
            json={"date": "2099-01-01T00:00:00Z", "parameter": param, "value": value, "status": "Concerning"},
            headers=doctor,
        )
    before = client.get("/api/emergencies", headers=doctor).json()
    client.get(f"/api/ai/risk-prediction/{pid}", headers=doctor)
    after = client.get("/api/emergencies", headers=doctor).json()
    assert before == after


def test_risk_prediction_needs_at_least_two_vitals(client, doctor, trained_model_dir, monkeypatch):
    monkeypatch.setenv("AI_ARTIFACT_DIR", str(trained_model_dir))
    created = client.post(
        "/api/patients",
        json={
            "name": "No Vitals", "age": 50, "gender": "Male", "phone": "+91 90000 00001",
            "email": "nv@example.com", "condition": "Observation", "status": "Stable",
            "priority": "Low", "admissionDate": "2026-10-01",
        },
        headers=doctor,
    ).json()
    res = client.get(f"/api/ai/risk-prediction/{created['id']}", headers=doctor)
    assert res.status_code == 422


def test_model_info_exposes_limitations(client, doctor, trained_model_dir, monkeypatch):
    monkeypatch.setenv("AI_ARTIFACT_DIR", str(trained_model_dir))
    info = client.get("/api/ai/model-info", headers=doctor).json()
    assert info["experimental"] is True
    assert info["limitations"]


def test_workflow_assessment_endpoint(client, doctor):
    pid = client.get("/api/patients", headers=doctor).json()[0]["id"]
    res = client.get(f"/api/ai/workflow-assessment/{pid}", headers=doctor)
    assert res.status_code == 200
    assert client.get("/api/ai/workflow-assessment/P9999", headers=doctor).status_code == 404

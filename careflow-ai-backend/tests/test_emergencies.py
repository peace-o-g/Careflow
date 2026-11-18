def _create(client, headers, severity="High", patient_id=None):
    pid = patient_id or client.get("/api/patients", headers=headers).json()[0]["id"]
    res = client.post(
        "/api/emergencies",
        json={"patientId": pid, "severity": severity, "reason": "Test alert raised by staff"},
        headers=headers,
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_staff_creates_alert_with_side_effects(client, nurse):
    pid = client.get("/api/patients", headers=nurse).json()[-1]["id"]
    before = len(client.get("/api/notifications", headers=nurse).json())
    alert = _create(client, nurse, patient_id=pid)
    assert alert["status"] == "Active"
    assert alert["createdBy"]
    patient = client.get(f"/api/patients/{pid}", headers=nurse).json()
    assert patient["requiresAttention"] is True
    assert patient["status"] == "Critical"
    assert len(client.get("/api/notifications", headers=nurse).json()) == before + 1


def test_lifecycle_acknowledge_escalate_resolve(client, doctor):
    alert = _create(client, doctor, severity="Medium")
    eid = alert["id"]

    ack = client.patch(f"/api/emergencies/{eid}/acknowledge", headers=doctor).json()
    assert ack["status"] == "Being Handled"
    assert ack["acknowledgedBy"] and ack["acknowledgedAt"]

    esc = client.patch(f"/api/emergencies/{eid}/escalate", headers=doctor).json()
    assert esc["severity"] == "Critical"
    assert esc["escalatedBy"] and esc["escalatedAt"]

    done = client.patch(f"/api/emergencies/{eid}/resolve", headers=doctor).json()
    assert done["status"] == "Resolved"
    assert done["resolvedBy"] and done["resolvedAt"]


def test_resolved_alert_cannot_be_changed(client, doctor):
    eid = _create(client, doctor)["id"]
    client.patch(f"/api/emergencies/{eid}/resolve", headers=doctor)
    for action in ("acknowledge", "escalate", "resolve"):
        assert client.patch(f"/api/emergencies/{eid}/{action}", headers=doctor).status_code == 409


def test_missing_alert_and_patient(client, doctor):
    assert client.patch("/api/emergencies/E9999/resolve", headers=doctor).status_code == 404
    res = client.post(
        "/api/emergencies",
        json={"patientId": "P9999", "severity": "High", "reason": "x"},
        headers=doctor,
    )
    assert res.status_code == 404


def test_requires_login(client):
    assert client.post("/api/emergencies", json={}).status_code == 401


def test_rules_are_configurable_placeholders(client, nurse):
    body = client.get("/api/emergencies/rules", headers=nurse).json()
    assert body["rules"]
    assert all(r["clinically_reviewed"] is False for r in body["rules"])


def test_rule_suggestions_never_create_alerts(client, doctor):
    pid = client.get("/api/patients", headers=doctor).json()[0]["id"]
    client.post(
        f"/api/patients/{pid}/progress",
        json={"date": "2099-01-01T00:00:00Z", "parameter": "Oxygen Saturation", "value": "80%", "status": "Concerning"},
        headers=doctor,
    )
    before = client.get("/api/emergencies", headers=doctor).json()
    suggestions = client.get(f"/api/emergencies/rule-suggestions/{pid}", headers=doctor).json()
    after = client.get("/api/emergencies", headers=doctor).json()
    assert suggestions, "SpO2 of 80% should trip a configured rule"
    assert len(before) == len(after)

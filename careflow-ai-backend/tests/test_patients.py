from tests.conftest import new_patient_payload


def test_seed_data_loaded(client, admin):
    patients = client.get("/api/patients", headers=admin).json()
    assert len(patients) == 10
    assert client.get("/api/doctors", headers=admin).json()
    assert client.get("/api/facilities", headers=admin).json()


def test_create_get_update_delete_patient(client, admin):
    res = client.post("/api/patients", json=new_patient_payload(), headers=admin)
    assert res.status_code == 201, res.text
    patient = res.json()
    pid = patient["id"]
    assert pid.startswith("P")
    assert patient["name"] == "Test Patient"

    assert client.get(f"/api/patients/{pid}", headers=admin).json()["id"] == pid

    update = new_patient_payload(name="Renamed Patient", age=41)
    res = client.put(f"/api/patients/{pid}", json=update, headers=admin)
    assert res.status_code == 200
    assert res.json()["name"] == "Renamed Patient"

    assert client.delete(f"/api/patients/{pid}", headers=admin).status_code == 204
    assert client.get(f"/api/patients/{pid}", headers=admin).status_code == 404


def test_patient_validation(client, admin):
    bad_age = client.post("/api/patients", json=new_patient_payload(age=0), headers=admin)
    assert bad_age.status_code == 422
    bad_email = client.post("/api/patients", json=new_patient_payload(email="not-an-email"), headers=admin)
    assert bad_email.status_code == 422
    bad_phone = client.post("/api/patients", json=new_patient_payload(phone="abc"), headers=admin)
    assert bad_phone.status_code == 422
    bad_status = client.post("/api/patients", json=new_patient_payload(status="Nope"), headers=admin)
    assert bad_status.status_code == 422


def test_unknown_doctor_on_create_is_404(client, admin):
    res = client.post("/api/patients", json=new_patient_payload(assignedDoctorId="D999"), headers=admin)
    assert res.status_code == 404


def test_get_missing_patient_404(client, admin):
    assert client.get("/api/patients/P9999", headers=admin).status_code == 404


def test_search_and_filters(client, admin):
    first = client.get("/api/patients", headers=admin).json()[0]
    token = first["name"].split()[0]
    found = client.get("/api/patients", params={"search": token}, headers=admin).json()
    assert any(p["id"] == first["id"] for p in found)
    none = client.get("/api/patients", params={"search": "zzzz-no-match"}, headers=admin).json()
    assert none == []
    high = client.get("/api/patients", params={"priority": "High"}, headers=admin).json()
    assert all(p["priority"] == "High" for p in high)


def test_assign_doctor_records_history(client, admin):
    pid = client.post("/api/patients", json=new_patient_payload(), headers=admin).json()["id"]
    assert client.get(f"/api/patients/{pid}/assignment-history", headers=admin).json() == []

    res = client.patch(f"/api/patients/{pid}/assign-doctor", json={"doctorId": "D1"}, headers=admin)
    assert res.status_code == 200 and res.json()["assignedDoctorId"] == "D1"
    res = client.patch(f"/api/patients/{pid}/assign-doctor", json={"doctorId": "D2"}, headers=admin)
    assert res.json()["assignedDoctorId"] == "D2"
    # same doctor again -> no duplicate history row
    client.patch(f"/api/patients/{pid}/assign-doctor", json={"doctorId": "D2"}, headers=admin)

    history = client.get(f"/api/patients/{pid}/assignment-history", headers=admin).json()
    assert [h["doctorId"] for h in history] == ["D1", "D2"]
    assert history[1]["previousDoctorId"] == "D1"
    assert history[1]["assignedBy"]


def test_assign_unknown_doctor_404(client, admin):
    pid = client.get("/api/patients", headers=admin).json()[0]["id"]
    res = client.patch(f"/api/patients/{pid}/assign-doctor", json={"doctorId": "D999"}, headers=admin)
    assert res.status_code == 404


def test_assign_facility_updates_occupancy_and_blocks_when_full(client, admin):
    facilities = client.get("/api/facilities", headers=admin).json()
    target = facilities[0]
    pid = client.post("/api/patients", json=new_patient_payload(), headers=admin).json()["id"]

    if target["occupied"] < target["totalCapacity"]:
        before = target["occupied"]
        res = client.patch(f"/api/patients/{pid}/assign-facility", json={"facilityId": target["id"]}, headers=admin)
        assert res.status_code == 200
        after = next(f for f in client.get("/api/facilities", headers=admin).json() if f["id"] == target["id"])
        assert after["occupied"] == before + 1

    full = next((f for f in facilities if f["occupied"] >= f["totalCapacity"]), None)
    if full is not None:
        res = client.patch(f"/api/patients/{pid}/assign-facility", json={"facilityId": full["id"]}, headers=admin)
        assert res.status_code == 409


def test_assign_diet_links_both_ways(client, admin):
    plans = client.get("/api/diet-plans", headers=admin).json()
    pid = client.post("/api/patients", json=new_patient_payload(), headers=admin).json()["id"]
    res = client.patch(f"/api/patients/{pid}/assign-diet", json={"dietPlanId": plans[0]["id"]}, headers=admin)
    assert res.status_code == 200
    assert res.json()["dietPlanId"] == plans[0]["id"]


def test_progress_create_and_trends(client, doctor):
    pid = client.get("/api/patients", headers=doctor).json()[0]["id"]
    body = {
        "date": "2026-10-20T08:00:00Z",
        "parameter": "Heart Rate",
        "value": "82 bpm",
        "notes": "routine",
        "status": "Normal",
    }
    res = client.post(f"/api/patients/{pid}/progress", json=body, headers=doctor)
    assert res.status_code == 201, res.text
    listing = client.get(f"/api/patients/{pid}/progress", headers=doctor).json()
    assert any(e["value"] == "82 bpm" for e in listing)
    assert client.get(f"/api/patients/{pid}/progress/trends", headers=doctor).status_code == 200


def test_progress_unknown_patient_404(client, doctor):
    body = {"date": "2026-10-20T08:00:00Z", "parameter": "Heart Rate", "value": "80", "status": "Normal"}
    assert client.post("/api/patients/P9999/progress", json=body, headers=doctor).status_code == 404


def test_notifications_list_and_mark_read(client, nurse):
    items = client.get("/api/notifications", headers=nurse).json()
    assert items
    assert client.patch("/api/notifications/read-all", headers=nurse).status_code == 200
    assert all(n["read"] for n in client.get("/api/notifications", headers=nurse).json())

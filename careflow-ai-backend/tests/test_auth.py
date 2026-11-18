from tests.conftest import EMAILS, PASSWORDS, new_patient_payload


def test_login_success_returns_token_and_user(client):
    res = client.post(
        "/api/auth/login",
        json={"email": EMAILS["Admin"], "password": PASSWORDS["Admin"], "role": "Admin"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["token"]
    assert body["user"]["role"] == "Admin"
    assert "hashedPassword" not in body["user"] and "hashed_password" not in body["user"]


def test_login_wrong_password_is_401(client):
    res = client.post(
        "/api/auth/login",
        json={"email": EMAILS["Admin"], "password": "wrong", "role": "Admin"},
    )
    assert res.status_code == 401
    assert "detail" in res.json()


def test_login_unknown_email_is_401_same_message(client):
    res = client.post(
        "/api/auth/login",
        json={"email": "nobody@careflow.demo", "password": "x", "role": "Admin"},
    )
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid email or password."


def test_login_role_mismatch_is_rejected(client):
    res = client.post(
        "/api/auth/login",
        json={"email": EMAILS["Nurse"], "password": PASSWORDS["Nurse"], "role": "Admin"},
    )
    assert res.status_code == 401


def test_passwords_are_stored_hashed():
    from database import SessionLocal
    import models

    with SessionLocal() as db:
        user = db.query(models.User).filter_by(email=EMAILS["Admin"]).one()
        assert user.hashed_password != PASSWORDS["Admin"]
        assert user.hashed_password.startswith("$2")


def test_protected_routes_require_token(client):
    assert client.get("/api/patients").status_code == 401
    assert client.get("/api/doctors").status_code == 401
    assert client.get("/api/emergencies").status_code == 401
    assert client.get("/api/auth/me").status_code == 401


def test_garbage_token_is_401(client):
    res = client.get("/api/patients", headers={"Authorization": "Bearer not-a-real-token"})
    assert res.status_code == 401


def test_me_returns_current_user(client, doctor):
    res = client.get("/api/auth/me", headers=doctor)
    assert res.status_code == 200
    assert res.json()["role"] == "Doctor"


def test_logout_requires_auth_and_succeeds(client, admin):
    assert client.post("/api/auth/logout").status_code == 401
    assert client.post("/api/auth/logout", headers=admin).status_code == 200


def test_register_is_admin_only(client, admin, doctor, nurse):
    body = {"name": "New Nurse", "email": "new.nurse@careflow.demo", "password": "secret12", "role": "Nurse"}
    assert client.post("/api/auth/register", json=body, headers=nurse).status_code == 403
    assert client.post("/api/auth/register", json=body, headers=doctor).status_code == 403
    assert client.post("/api/auth/register", json=body, headers=admin).status_code == 201
    # duplicate
    assert client.post("/api/auth/register", json=body, headers=admin).status_code == 409
    # the new account can log in
    res = client.post(
        "/api/auth/login",
        json={"email": body["email"], "password": body["password"], "role": "Nurse"},
    )
    assert res.status_code == 200


def test_validation_error_shape(client, admin):
    res = client.post("/api/patients", json={"name": ""}, headers=admin)
    assert res.status_code == 422
    body = res.json()
    assert isinstance(body["detail"], str)
    assert body["errors"] and "field" in body["errors"][0]


def test_rbac_nurse_cannot_delete_or_assign(client, nurse, admin):
    created = client.post("/api/patients", json=new_patient_payload(), headers=admin).json()
    pid = created["id"]
    assert client.delete(f"/api/patients/{pid}", headers=nurse).status_code == 403
    res = client.patch(f"/api/patients/{pid}/assign-doctor", json={"doctorId": "D1"}, headers=nurse)
    assert res.status_code == 403

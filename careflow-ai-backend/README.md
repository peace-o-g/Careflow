For the integrated local edition, start with the [project setup guide](../README.md). The Windows launcher generates installation-specific passwords and stores the database under your user profile. The standalone examples below describe developer mode.

# CareFlow AI — Backend

FastAPI + SQLite + SQLAlchemy backend for the CareFlow AI patient-support and
healthcare-workflow app (BCA academic project). **All data is fictional.**

> **Safety statement.** This system supports staff workflow. It does not
> diagnose, prescribe, or replace clinicians. Diet plans and facility
> assignments are entered by staff. Emergency alerts are raised, acknowledged,
> escalated and resolved by people. The rule engine and the ML model only
> *suggest*; they never create, escalate or resolve an alert.

---

## 1. What is implemented (and what is not)

| Area | Status |
|---|---|
| Auth: login / logout / me, JWT, bcrypt-hashed passwords, roles Admin / Doctor / Nurse, role checks on every write | Implemented |
| Admin-only staff account creation (`POST /api/auth/register`) | Implemented |
| Patients: register, view, update, delete (Admin), search & filter, validation | Implemented |
| Doctors: list / create / get / update, assign to patient, **assignment history** | Implemented |
| Facilities (occupancy kept in sync on assignment, 409 when full) and diet plans (staff-entered, assignable) | Implemented |
| Progress & vitals: add, history, trend series per parameter | Implemented |
| Emergencies: create, acknowledge, escalate, resolve, audit fields (who / when), 409 on already-resolved | Implemented |
| Config-driven escalation **suggestions** (`escalation_rules.json`) | Implemented — thresholds are **placeholders, not clinically reviewed** |
| Notifications stored on the server (list, create, mark read, delete) | Implemented |
| AI workflow assessment (deterministic rules, same logic the UI always showed) | Implemented |
| AI risk band (scikit-learn RandomForest) | **Experimental** — trained on **synthetic** data, see §8 |
| Automated tests (pytest) | Implemented (see §7) |
| Database migrations (Alembic) | **Not implemented** — tables are created with `create_all`; to change the schema in development, delete `careflow.db` or run `python seed.py --reset` |
| Token revocation on logout | Implemented — logout revokes the signed token until its expiry |
| Password reset, account lockout, rate limiting, audit-log table, HTTPS | **Not implemented** |
| Per-doctor data scoping (a doctor sees all patients) | **Not implemented** |

## 2. Project layout

```
careflow-ai-backend/
├── main.py              FastAPI app, CORS, error handlers, router registration
├── config.py            Settings read from environment / .env
├── database.py          SQLAlchemy engine, session, init_db
├── models.py            ORM tables
├── schemas.py           Pydantic request/response models (camelCase JSON)
├── enums.py             Allowed values (match the frontend types)
├── seed.py              Fictional demo data + demo login accounts
├── escalation_rules.json  Configurable alert-suggestion rules
├── routers/             auth, patients, doctors, facilities, diet_plans,
│                        progress, emergencies, notifications, ai
├── services/            security (JWT/bcrypt), deps (auth/RBAC), escalation,
│                        workflow_rules, assignments, notify, ids, vitals
├── ai/                  dataset.py, train.py, risk_model.py (ML, isolated)
├── seed_data/           JSON used by seed.py
├── tests/               pytest suite
├── requirements.txt  .env.example  .gitignore  pytest.ini
```

## 3. Windows + VS Code setup (step by step)

Requires **Python 3.10+** (check with `py --version`; get it from python.org and
tick "Add python.exe to PATH" if missing). Open the `careflow-ai-backend` folder
in VS Code, then open a terminal (**Terminal → New Terminal**, PowerShell).

1. **Create a virtual environment**
   ```powershell
   py -m venv venv
   ```
2. **Activate it**
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```
   If PowerShell says scripts are disabled, run once:
   `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then retry.
   (Command Prompt instead: `venv\Scripts\activate.bat`.)
   Your prompt should now start with `(venv)`.
3. **Tell VS Code to use it**: `Ctrl+Shift+P` → *Python: Select Interpreter* → choose the one in `.\venv`.
4. **Install dependencies**
   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```
5. **Create your config**
   ```powershell
   copy .env.example .env
   python -c "import secrets; print(secrets.token_urlsafe(48))"
   ```
   Open `.env` and paste the printed value as `SECRET_KEY=`. Never commit `.env`.
6. **Create and seed the database.** This happens automatically the first time
   the server starts (`AUTO_SEED_ON_STARTUP=true`). To do it by hand, or to
   wipe and start again:
   ```powershell
   python seed.py            # seed only if empty
   python seed.py --reset    # drop everything and re-seed
   ```
   The SQLite file `careflow.db` appears in the project folder.
7. **Train the experimental ML model** (optional; the AI risk endpoint returns
   `503` with instructions until you do):
   ```powershell
   python -m ai.train
   ```
   It prints the hold-out metrics it computed and writes
   `ai/artifacts/risk_model.joblib` and `ai/artifacts/metrics.json`.
8. **Start the backend**
   ```powershell
   uvicorn main:app --reload --port 8000
   ```
   Health check: <http://localhost:8000/api/health> → `{"status":"ok"}`.
   Swagger UI: <http://localhost:8000/docs>.
9. **Run the tests** (in a second terminal with the venv active):
   ```powershell
   pytest
   ```
   Tests use a temporary database and a temporary model folder, so they never
   touch your real `careflow.db` or your trained model.

### Demo logins (fictional, local development only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@careflow.demo | admin123 |
| Doctor | doctor@careflow.demo | doctor123 |
| Nurse | nurse@careflow.demo | nurse123 |

They are created by the seed script; change the passwords with `DEMO_*_PASSWORD`
in `.env` before seeding, and never keep these accounts on a real deployment.

## 4. Connect the React frontend

1. In the **frontend** folder (`careflow-ai`) copy `.env.example` to `.env`:
   `VITE_API_BASE_URL=http://localhost:8000/api`
2. `npm install` then `npm run dev` (opens <http://localhost:5173>).
3. Keep the backend running. Sign in with a demo account or the form (the role
   dropdown must match the account's role).

If the backend is stopped, the app shows a "Can't load CareFlow AI" screen with
a **Try again** button. CORS allows `http://localhost:5173` and
`http://127.0.0.1:5173`; change `CORS_ORIGINS` in `.env` if you use another port.

## 5. Testing every API with `/docs`

1. Open <http://localhost:8000/docs>.
2. Expand **auth → POST /api/auth/login → Try it out**, send
   `{"email":"admin@careflow.demo","password":"admin123","role":"Admin"}`.
3. Copy the `token` value from the response.
4. Click **Authorize** (top right), paste the token (no "Bearer " prefix), **Authorize**.
5. Now try any endpoint. A `401` means you are not authorized or the token
   expired; `403` means your role is not allowed (log in as another role to compare).

Suggested walk-through: `GET /api/patients` → `POST /api/patients` →
`PATCH /api/patients/{id}/assign-doctor` → `GET /api/patients/{id}/assignment-history`
→ `POST /api/progress` → `GET /api/patients/{id}/progress/trends` →
`GET /api/emergencies/rule-suggestions/{id}` → `POST /api/emergencies` →
`PATCH /api/emergencies/{id}/acknowledge` → `…/escalate` → `…/resolve` →
`GET /api/ai/workflow-assessment/{id}` → `GET /api/ai/risk-prediction/{id}`.

## 6. Endpoints

All paths are under `/api`. Everything except `login` and `health` needs a Bearer token.
Roles: **A**dmin, **D**octor, **N**urse. "Any" = any signed-in user (reads).

| Method & path | Who | Purpose |
|---|---|---|
| POST `/auth/login` | public | Email + password + role → JWT |
| POST `/auth/logout` | any | Stateless; client discards token |
| GET `/auth/me` | any | Current user (session restore) |
| POST `/auth/register` | A | Create a staff login |
| GET `/patients` | any | List; optional `search`, `status`, `priority`, `doctorId`, `facilityId` |
| POST `/patients` | A D N | Register patient |
| GET `/patients/{id}` | any | One patient |
| PUT `/patients/{id}` | A D N | Update patient |
| DELETE `/patients/{id}` | A | Delete patient (also deletes their vitals & alerts) |
| PATCH `/patients/{id}/assign-doctor` | A D | Assign doctor (logged) |
| GET `/patients/{id}/assignment-history` | any | Doctor-assignment history |
| PATCH `/patients/{id}/assign-facility` | A D | Assign facility (409 if full) |
| PATCH `/patients/{id}/assign-diet` | A D | Assign diet plan |
| GET/POST `/doctors`, GET/PUT `/doctors/{id}` | read: any; create: A; update: A D | Doctor profiles |
| GET/POST `/facilities`, GET/PUT `/facilities/{id}` | read: any; write: A | Facilities |
| GET/POST `/diet-plans`, GET/PUT `/diet-plans/{id}` | read: any; write: A D | Staff-entered diet plans |
| GET `/progress` | any | All vitals entries |
| POST `/progress` | A D N | Add an entry (body has `patientId`) |
| GET/POST `/patients/{id}/progress` | read: any; write: A D N | One patient's history / add |
| GET `/patients/{id}/progress/trends` | any | Per-parameter series for charts |
| GET `/emergencies` · GET `/emergencies/{id}` | any | List / one |
| POST `/emergencies` | A D N | Raise an alert (flags patient, stores notification) |
| PATCH `/emergencies/{id}/acknowledge` · `/escalate` · `/resolve` | A D N | Status changes with who/when recorded |
| GET `/emergencies/rules` | any | Configured suggestion rules |
| GET `/emergencies/rule-suggestions/{patientId}` | any | Rules tripped by latest vitals (suggestion only) |
| GET/POST `/notifications`, PATCH `/notifications/read-all`, PATCH `/notifications/{id}/read`, DELETE `/notifications/{id}` | any (create: A D N) | Notifications |
| GET `/ai/workflow-assessment/{patientId}` | any | Rule-based workflow decision support |
| GET `/ai/risk-prediction/{patientId}` | any | **EXPERIMENTAL** ML risk band |
| GET `/ai/model-info` | any | Training provenance, metrics, limitations |
| GET `/health` | public | Liveness |

Errors always look like `{"detail": "readable message"}`; validation errors (422)
also include an `errors` list of `{field, message}`.

## 7. Tests

`pytest` runs: auth & RBAC (login, wrong password, role mismatch, hashed
passwords, protected routes, admin-only register), patient CRUD/validation/search,
assignment + history, facility capacity, diet link, vitals, notifications,
emergency lifecycle and audit fields, rule suggestions never creating alerts,
and the AI module (no target/workflow columns in features, disjoint stratified
split, preprocessing inside the pipeline, deterministic training, 503 without a
model, 422 with too few vitals, experimental flags, prediction never changing alerts).

These tests prove the code behaves as designed. They do **not** prove clinical
accuracy of any rule or model.

## 8. The AI / ML module (`ai/`)

Two separate things:

1. **Workflow assessment** (`services/workflow_rules.py`) — deterministic rules
   over a patient's status, priority and recent vitals (a port of the logic the
   UI originally ran locally). Not ML.
2. **Risk band model** (`ai/`) — **experimental**.

**Dataset and honesty note.** No openly licensed real dataset suitable for
inpatient priority ranking ships with this project. Realistic sources (e.g.
MIMIC-IV on PhysioNet) require credentialed access and a data-use agreement and
cannot be redistributed. So the default is a **synthetic development dataset**
(`ai/dataset.py`): vitals sampled from invented distributions, labels from a
hand-written scoring rule plus noise, ~15% of values masked to mimic missing
charting. Metrics therefore measure how well the model reproduces that
invented rule — **not** clinical accuracy. Do not quote them as medical
performance. The numbers are computed by each training run and stored in
`ai/artifacts/metrics.json`; nothing is hard-coded.

**Pipeline.** Stratified train/test split first → median imputation + scaling
inside the scikit-learn `Pipeline` (fitted on training data only) → 5-fold CV on
the training split only → RandomForest → hold-out evaluation (accuracy,
balanced accuracy, macro-F1, per-class precision/recall, confusion matrix).
Features are age + the four vitals only; status, priority and alert flags are
never inputs (no leakage).

**Using a real dataset.** Export a CSV with the columns listed in
`ai/dataset.py` and run `python -m ai.train --csv path\to\data.csv`. Only with
proper ethics approval, de-identification and clinician review would the
results mean anything.

**Limits.** Uses only age and the latest vitals; ignores history, medication and
context; median-imputes missing values; not a medical device; never creates or
resolves alerts; must not be the sole basis for any decision.

## 9. Security notes

* Passwords are hashed with bcrypt; plain passwords are never stored or returned.
* `SECRET_KEY` comes from `.env`. If unset, a development-only key is used and a
  warning is printed — always set your own.
* Secrets and `.env` are git-ignored; `.env.example` holds placeholders only.
* The frontend keeps the token in `localStorage` (survives refresh; readable by
  any script on the page). Acceptable for a local academic project; a real
  deployment should use httpOnly cookies and HTTPS.
* SQLAlchemy parameterises all queries; inputs are validated by Pydantic.

## 10. Known limitations

* Escalation thresholds in `escalation_rules.json` are placeholders
  (`clinically_reviewed: false`) and must be reviewed by clinicians before any use.
* ML model uses synthetic data (see §8).
* No Alembic migrations, no token revocation, no rate limiting, no password reset.
* Any signed-in doctor or nurse can read all patients (no per-doctor scoping).
* Doctors' login accounts link to a doctor profile (`doctorProfileId`) but that
  link does not currently restrict access.
* This project was **not** exercised against a live server by its author's
  tooling in the build sandbox (package downloads were blocked there); run
  `pytest` and the `/docs` walk-through on your machine and report anything
  that fails.

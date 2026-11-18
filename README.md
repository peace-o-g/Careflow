# CareFlow AI — Intelligent Patient Support & Healthcare Management System

A frontend healthcare workflow and patient-support dashboard, built as a BCA
major project. It helps authorized healthcare staff (Admin / Doctor / Nurse)
manage patients, assign doctors and facilities, assign diet plans, monitor
patient progress, and handle emergency escalation — all on local mock data.

> **Academic project — not a real medical system.** CareFlow AI does not
> diagnose disease, prescribe medication, or replace a doctor. Its
> "AI-Assisted Patient Support" panel only generates a **workflow-level**
> suggestion (priority, monitoring frequency, whether staff should follow
> up) from data already on the patient's record. Every screen that shows an
> AI result also shows: *"AI-generated decision support. Final medical
> decisions must be made by qualified healthcare professionals."*

---

## Tech stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- React Router v6
- Recharts (charts)
- Lucide React (icons)
- Local mock data + an in-memory API service layer (no backend required)

## Getting started

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (typically `http://localhost:5173`).

Other scripts:

```bash
npm run build     # type-check and build a production bundle to dist/
npm run preview   # preview the production build locally
npm run lint       # run ESLint
```

## Demo login

The login page has a role-based sign-in form (Admin / Doctor / Nurse) plus
one-click demo buttons. Manual credentials:

| Role   | Email                  | Password   |
|--------|-------------------------|------------|
| Admin  | admin@careflow.demo     | admin123   |
| Doctor | doctor@careflow.demo    | doctor123  |
| Nurse  | nurse@careflow.demo     | nurse123   |

## What you can do

- **Dashboard** — key stats, patient/progress/emergency charts, recent
  updates, upcoming follow-ups, active emergency alerts, and quick actions.
- **Patients** — searchable/filterable table; add, edit, assign doctor,
  assign facility, assign diet, view progress, view full profile.
- **Patient Details** — full profile, medical history, assigned
  doctor/facility/diet, progress timeline, recent alerts, and the
  AI-Assisted Patient Support panel.
- **Doctors** — staff directory, current patient load, assign a patient,
  view a doctor's assigned patients, edit availability.
- **Facilities** — bed/unit capacity with visual occupancy indicators;
  assign a facility to a patient.
- **Diet Plans** — create/edit plans (breakfast/lunch/dinner/snacks),
  assign a plan to a patient, track adherence.
- **Patient Progress** — per-patient vitals charts (heart rate,
  temperature, blood pressure, oxygen saturation) and a chronological
  history; add new progress entries.
- **Emergency Center** — active/resolved emergencies, assign doctor/
  facility, escalate, and resolve (with a confirmation dialog). Creating an
  emergency also raises a notification and flags the patient as requiring
  attention.
- **Notifications** — mark as read / mark all as read / delete.
- **Settings** — profile, account, notification preferences, system
  settings (frontend-only demo toggles).

All actions update in-memory React state immediately — no page reloads,
no backend required.

## Project structure

```
careflow-ai/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── public/
│   └── favicon.svg
└── src/
    ├── main.tsx
    ├── App.tsx                 # routes + auth guard
    ├── index.css
    ├── types/
    │   └── index.ts            # all shared TypeScript types
    ├── data/                   # mock/demo data (patients, doctors, ...)
    │   ├── patients.ts
    │   ├── doctors.ts
    │   ├── facilities.ts
    │   ├── dietPlans.ts
    │   ├── progress.ts
    │   ├── emergencies.ts
    │   └── notifications.ts
    ├── services/
    │   ├── api.ts               # mock API layer — see note below
    │   └── aiSupport.ts         # mock AI workflow-assessment logic
    ├── context/
    │   └── AppContext.tsx       # global state + actions (the "store")
    ├── utils/
    │   └── helpers.ts           # formatting, badge tones, validation
    ├── components/
    │   ├── layout/               # Sidebar, TopBar, AppLayout
    │   ├── common/               # Modal, Badge, Toggle, form fields, etc.
    │   ├── dashboard/            # charts, quick actions, side panels
    │   ├── patients/             # table, filters, forms, assignment modals
    │   ├── doctors/               # doctor card + modals
    │   ├── facilities/            # facility card + assignment modal
    │   ├── diet/                  # diet plan card + forms
    │   ├── progress/               # vitals chart, timeline, add-update modal
    │   └── emergency/              # emergency card + alert modal
    └── pages/
        ├── Login.tsx
        ├── Dashboard.tsx
        ├── Patients.tsx
        ├── PatientDetails.tsx
        ├── Doctors.tsx
        ├── Facilities.tsx
        ├── DietPlans.tsx
        ├── Progress.tsx
        ├── Emergency.tsx
        ├── Notifications.tsx
        ├── Settings.tsx
        └── NotFound.tsx
```

## Connecting a real backend later

`src/services/api.ts` is the only place that talks to "the backend." Every
function there currently reads/writes local mock data and resolves after a
short simulated delay — but the rest of the app (pages, context) already
calls this file exactly like it would call a REST API. To wire up a real
Python FastAPI backend later:

```
React Frontend  →  API Service (src/services/api.ts)  →  Python FastAPI
                                                         →  MySQL Database
                                                         →  AI/ML Module
```

1. Set a real `API_BASE_URL` in `api.ts`.
2. Replace each function body with a `fetch(...)` call to the matching
   endpoint (each function already has a suggested `METHOD /route` comment
   above it).
3. Keep function names and return types the same — no other file needs to
   change.

The same idea applies to `src/services/aiSupport.ts`: swap its local
scoring logic for a call to a future `/ai/workflow-assessment/:patientId`
endpoint; the return shape (`AIWorkflowAssessment`) already matches what
that endpoint should return.

## Notes

- All patient, doctor, and emergency data is **fictional demo data**
  generated for this project — no real patient information is used.
- Data lives in React state for the session; refreshing the page resets it
  back to the seed mock data (there is no backend or persistent database
  yet — see above).
- Tables scroll horizontally on small screens so no data is cut off; the
  sidebar collapses to an off-canvas menu on mobile/tablet widths.

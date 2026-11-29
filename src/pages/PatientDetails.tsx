import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Stethoscope,
  Building2,
  Utensils,
  Activity,
  Siren,
  Phone,
  Mail,
  MapPin,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import { priorityTone, statusTone, formatDate, formatDateTime } from '../utils/helpers';
import PatientFormModal from '../components/patients/PatientFormModal';
import { AssignDoctorModal, AssignFacilityModal, AssignDietModal } from '../components/patients/AssignmentModals';
import AddProgressModal from '../components/progress/AddProgressModal';
import EmergencyModal from '../components/emergency/EmergencyModal';
import AIWorkflowPanel from '../components/patients/AIWorkflowPanel';
import ProgressTimeline from '../components/progress/ProgressTimeline';

export default function PatientDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentUser, getPatient, getDoctor, getFacility, getDietPlan, progress, notifications } = useApp();

  const patient = getPatient(id ?? null);

  const [editOpen, setEditOpen] = useState(false);
  const [assignDoctorOpen, setAssignDoctorOpen] = useState(false);
  const [assignFacilityOpen, setAssignFacilityOpen] = useState(false);
  const [assignDietOpen, setAssignDietOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);

  if (!patient) {
    return (
      <div className="rounded-card border border-line bg-surface p-8 text-center">
        <p className="text-sm text-ink-500">Patient not found.</p>
        <button onClick={() => navigate('/patients')} className="mt-3 text-sm font-medium text-brand-700 hover:text-brand-800">
          Back to Patients
        </button>
      </div>
    );
  }

  const doctor = getDoctor(patient.assignedDoctorId);
  const facility = getFacility(patient.facilityId);
  const dietPlan = getDietPlan(patient.dietPlanId);
  const patientProgress = progress.filter((p) => p.patientId === patient.id);
  const patientAlerts = notifications.filter((n) => n.patientId === patient.id).slice(0, 5);

  return (
    <div>
      <button
        onClick={() => navigate('/patients')}
        className="mb-4 flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft size={15} />
        Back to Patients
      </button>

      <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 shadow-panel sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-800">
            {patient.name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-ink-900">{patient.name}</h1>
              <Badge tone={statusTone(patient.status)}>{patient.status}</Badge>
              <Badge tone={priorityTone(patient.priority)}>{patient.priority} priority</Badge>
            </div>
            <p className="mt-1 text-sm text-ink-500">
              {patient.id} · {patient.age} yrs · {patient.gender}
            </p>
            <p className="mt-1 text-sm text-ink-700">{patient.condition}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setEditOpen(true)} className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            <Pencil size={14} /> Edit Patient
          </button>
          {currentUser?.role !== 'Nurse' && <button onClick={() => setAssignDoctorOpen(true)} className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            <Stethoscope size={14} /> Assign Doctor
          </button>}
          {currentUser?.role !== 'Nurse' && <button onClick={() => setAssignFacilityOpen(true)} className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            <Building2 size={14} /> Assign Facility
          </button>}
          {currentUser?.role !== 'Nurse' && <button onClick={() => setAssignDietOpen(true)} className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            <Utensils size={14} /> Assign Diet
          </button>}
          <button onClick={() => setProgressOpen(true)} className="flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft">
            <Activity size={14} /> Add Progress Update
          </button>
          <button
            onClick={() => setEmergencyOpen(true)}
            className="flex items-center gap-1.5 rounded-md bg-critical px-3 py-2 text-sm font-medium text-white hover:bg-critical/90"
          >
            <Siren size={14} /> Create Emergency Alert
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-sm font-semibold text-ink-900">Patient information</h2>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2 text-ink-700">
                <Phone size={14} className="text-ink-500" /> {patient.phone}
              </div>
              <div className="flex items-center gap-2 text-ink-700">
                <Mail size={14} className="text-ink-500" /> {patient.email}
              </div>
              <div className="flex items-center gap-2 text-ink-700 sm:col-span-2">
                <MapPin size={14} className="text-ink-500" /> {patient.address || '—'}
              </div>
              <div className="flex items-center gap-2 text-ink-700">
                <Calendar size={14} className="text-ink-500" /> Admitted {formatDate(patient.admissionDate)}
              </div>
              <div className="flex items-center gap-2 text-ink-700">
                <Calendar size={14} className="text-ink-500" /> Next follow-up {formatDateTime(patient.nextFollowUp)}
              </div>
            </dl>
          </section>

          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-sm font-semibold text-ink-900">Medical history</h2>
            <p className="mt-2 text-sm text-ink-700">{patient.medicalHistory || 'No medical history on file.'}</p>
          </section>

          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink-900">Progress timeline</h2>
              <button onClick={() => navigate(`/progress?patient=${patient.id}`)} className="text-xs font-medium text-brand-700 hover:text-brand-800">
                Open full view
              </button>
            </div>
            <div className="mt-3">
              <ProgressTimeline entries={patientProgress} />
            </div>
          </section>

          <AIWorkflowPanel patient={patient} progress={patientProgress} />
        </div>

        <div className="space-y-6">
          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-sm font-semibold text-ink-900">Assigned doctor</h2>
            {doctor ? (
              <div className="mt-2 text-sm">
                <p className="font-medium text-ink-900">{doctor.name}</p>
                <p className="text-ink-500">{doctor.specialization} · {doctor.department}</p>
                <p className="mt-1 text-ink-700">{doctor.contactPhone}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-500">No doctor assigned yet.</p>
            )}
          </section>

          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-sm font-semibold text-ink-900">Assigned facility</h2>
            {facility ? (
              <div className="mt-2 text-sm">
                <p className="font-medium text-ink-900">{facility.name}</p>
                <p className="text-ink-500">{facility.type}</p>
                <p className="mt-1 text-ink-700">
                  {facility.occupied}/{facility.totalCapacity} beds occupied
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-500">No facility assigned yet.</p>
            )}
          </section>

          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-sm font-semibold text-ink-900">Diet plan</h2>
            {dietPlan ? (
              <div className="mt-2 text-sm">
                <p className="font-medium text-ink-900">{dietPlan.name}</p>
                <p className="text-ink-500">{dietPlan.dietaryRestrictions}</p>
                <p className="mt-1 text-ink-700">Adherence: {dietPlan.adherencePercent}%</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-500">No diet plan assigned yet.</p>
            )}
          </section>

          <section className="rounded-card border border-line bg-surface p-5 shadow-panel">
            <h2 className="text-sm font-semibold text-ink-900">Recent alerts</h2>
            {patientAlerts.length === 0 ? (
              <p className="mt-2 text-sm text-ink-500">No alerts for this patient.</p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {patientAlerts.map((n) => (
                  <li key={n.id} className="text-sm">
                    <p className="font-medium text-ink-900">{n.title}</p>
                    <p className="text-xs text-ink-500">{formatDateTime(n.time)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <PatientFormModal open={editOpen} onClose={() => setEditOpen(false)} patient={patient} />
      <AssignDoctorModal open={assignDoctorOpen} onClose={() => setAssignDoctorOpen(false)} patient={patient} />
      <AssignFacilityModal open={assignFacilityOpen} onClose={() => setAssignFacilityOpen(false)} patient={patient} />
      <AssignDietModal open={assignDietOpen} onClose={() => setAssignDietOpen(false)} patient={patient} />
      <AddProgressModal open={progressOpen} onClose={() => setProgressOpen(false)} patientId={patient.id} patientName={patient.name} />
      <EmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} fixedPatientId={patient.id} />
    </div>
  );
}

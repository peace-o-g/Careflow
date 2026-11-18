import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import DoctorCard from '../components/doctors/DoctorCard';
import { DoctorDetailModal, AssignPatientToDoctorModal, EditDoctorModal } from '../components/doctors/DoctorModals';
import type { Doctor } from '../types';

export default function Doctors() {
  const { doctors, patients } = useApp();
  const [search, setSearch] = useState('');
  const [viewDoctor, setViewDoctor] = useState<Doctor | null>(null);
  const [assignDoctor, setAssignDoctor] = useState<Doctor | null>(null);
  const [editDoctor, setEditDoctor] = useState<Doctor | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((d) => d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q));
  }, [doctors, search]);

  const patientCount = (doctorId: string) => patients.filter((p) => p.assignedDoctorId === doctorId).length;

  return (
    <div>
      <PageHeader title="Doctors" description={`${doctors.length} doctors on staff`} />

      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or specialization…"
          className="w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((doctor) => (
          <DoctorCard
            key={doctor.id}
            doctor={doctor}
            patientCount={patientCount(doctor.id)}
            onView={() => setViewDoctor(doctor)}
            onAssignPatient={() => setAssignDoctor(doctor)}
            onEdit={() => setEditDoctor(doctor)}
          />
        ))}
      </div>

      <DoctorDetailModal open={!!viewDoctor} onClose={() => setViewDoctor(null)} doctor={viewDoctor} />
      <AssignPatientToDoctorModal open={!!assignDoctor} onClose={() => setAssignDoctor(null)} doctor={assignDoctor} />
      <EditDoctorModal open={!!editDoctor} onClose={() => setEditDoctor(null)} doctor={editDoctor} />
    </div>
  );
}

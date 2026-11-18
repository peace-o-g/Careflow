import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import FacilityCard from '../components/facilities/FacilityCard';
import AssignPatientToFacilityModal from '../components/facilities/AssignPatientToFacilityModal';
import { Building2, BedDouble, AlertTriangle } from 'lucide-react';
import type { Facility } from '../types';

export default function Facilities() {
  const { facilities } = useApp();
  const [assignFacility, setAssignFacility] = useState<Facility | null>(null);

  const totalCapacity = facilities.reduce((sum, f) => sum + f.totalCapacity, 0);
  const totalOccupied = facilities.reduce((sum, f) => sum + f.occupied, 0);
  const nearingCapacity = facilities.filter((f) => f.occupied / f.totalCapacity >= 0.9).length;

  return (
    <div>
      <PageHeader title="Facilities" description="Bed and unit capacity across the hospital" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Units" value={facilities.length} icon={Building2} tone="brand" />
        <StatCard label="Beds Occupied" value={`${totalOccupied}/${totalCapacity}`} icon={BedDouble} tone="success" />
        <StatCard label="Nearing Capacity" value={nearingCapacity} icon={AlertTriangle} tone="warning" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {facilities.map((facility) => (
          <FacilityCard key={facility.id} facility={facility} onAssign={() => setAssignFacility(facility)} />
        ))}
      </div>

      <AssignPatientToFacilityModal open={!!assignFacility} onClose={() => setAssignFacility(null)} facility={assignFacility} />
    </div>
  );
}

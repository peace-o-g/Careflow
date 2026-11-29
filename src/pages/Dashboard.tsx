import React from 'react';
import { Users, Activity, AlertCircle, Siren } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/common/StatCard';
import PageHeader from '../components/common/PageHeader';
import { PatientOverviewChart, ProgressOverviewChart, EmergencyBreakdownChart } from '../components/dashboard/DashboardCharts';
import QuickActions from '../components/dashboard/QuickActions';
import { RecentUpdatesPanel, FollowUpsPanel, EmergencyAlertsPanel } from '../components/dashboard/DashboardPanels';

export default function Dashboard() {
  const { patients, emergencies, currentUser, getPatient } = useApp();

  const totalPatients = patients.length;
  const activePatients = patients.filter((p) => p.status !== 'Discharged').length;
  const requiringAttention = patients.filter((p) => p.requiresAttention).length;
  const activeEmergencies = emergencies.filter((e) => e.status !== 'Resolved').length;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${currentUser?.name.split(' ')[0]}`}
        description="Here's what's happening across your patients today."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Patients" value={totalPatients} icon={Users} tone="brand" />
        <StatCard label="Active Patients" value={activePatients} icon={Activity} tone="success" />
        <StatCard label="Requiring Attention" value={requiringAttention} icon={AlertCircle} tone="warning" />
        <StatCard label="Active Emergencies" value={activeEmergencies} icon={Siren} tone="critical" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-3">
          <PatientOverviewChart patients={patients} />
          <ProgressOverviewChart patients={patients} />
          <div className="md:col-span-2">
            <EmergencyBreakdownChart emergencies={emergencies} />
          </div>
        </div>
        <div className="xl:col-span-1">
          <QuickActions />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <RecentUpdatesPanel patients={patients} />
        <FollowUpsPanel patients={patients} />
        <EmergencyAlertsPanel
          emergencies={emergencies}
          getPatientName={(id) => getPatient(id)?.name ?? 'Unknown patient'}
        />
      </div>
    </div>
  );
}

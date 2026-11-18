import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import ToastStack from '../common/ToastStack';

const titleMap: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/patients': 'Patients',
  '/doctors': 'Doctors',
  '/facilities': 'Facilities',
  '/diet-plans': 'Diet Plans',
  '/progress': 'Patient Progress',
  '/emergency': 'Emergency Center',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

function resolveTitle(pathname: string): string {
  if (titleMap[pathname]) return titleMap[pathname];
  if (pathname.startsWith('/patients/')) return 'Patient Details';
  return 'CareFlow AI';
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        <TopBar title={resolveTitle(location.pathname)} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>
      <ToastStack />
    </div>
  );
}

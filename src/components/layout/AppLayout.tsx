import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import ToastStack from '../common/ToastStack';

const titleMap: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/handovers': 'Shift handover',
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

  React.useLayoutEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar title={resolveTitle(location.pathname)} onMenuClick={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] min-w-0 flex-1 px-4 py-6 sm:px-6 xl:px-8 xl:py-8">
          <React.Suspense fallback={<p role="status" className="py-6 text-sm text-ink-500">Loading page…</p>}>
            <Outlet />
          </React.Suspense>
        </main>
      </div>
      <ToastStack />
    </div>
  );
}

import { useApp } from '../../context/AppContext';
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, Eye, Pencil, Stethoscope, Building2, Utensils, Activity, Trash2 } from 'lucide-react';
import type { Doctor, Facility, Patient } from '../../types';
import Badge from '../common/Badge';
import { priorityTone, statusTone, formatDateTime } from '../../utils/helpers';

interface Props {
  patients: Patient[];
  getDoctor: (id: string | null) => Doctor | undefined;
  getFacility: (id: string | null) => Facility | undefined;
  onView: (p: Patient) => void;
  onEdit: (p: Patient) => void;
  onAssignDoctor: (p: Patient) => void;
  onAssignFacility: (p: Patient) => void;
  onAssignDiet: (p: Patient) => void;
  onViewProgress: (p: Patient) => void;
  onDelete: (p: Patient) => void;
}

export default function PatientTable({
  patients,
  getDoctor,
  getFacility,
  onView,
  onEdit,
  onAssignDoctor,
  onAssignFacility,
  onAssignDiet,
  onViewProgress,
  onDelete,
}: Props) {
  const { currentUser } = useApp();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  function updatePosition() {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const height = Math.min(300, window.innerHeight - 16);
    setPosition({
      left: Math.max(8, Math.min(rect.right - 192, window.innerWidth - 200)),
      top: rect.bottom + height + 4 < window.innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - height),
    });
  }

  useEffect(() => {
    if (!openMenu) return;
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true });
    const close = () => setOpenMenu(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        triggerRef.current?.focus({ preventScroll: true });
      }
    };
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    const onScroll = (e: Event) => {
      if (e.target !== menuRef.current) updatePosition();
    };
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [openMenu]);

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-panel">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-line bg-canvas">
            <tr className="text-xs font-medium text-ink-500">
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Age / Gender</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assigned Doctor</th>
              <th className="px-4 py-3">Facility</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Last Update</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {patients.map((p) => {
              const doctor = getDoctor(p.assignedDoctorId);
              const facility = getFacility(p.facilityId);
              return (
                <tr key={p.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3">
                    <button onClick={() => onView(p)} className="text-left hover:underline">
                      <p className="font-medium text-ink-900">{p.name}</p>
                      <p className="text-xs text-ink-500">{p.id}</p>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {p.age} · {p.gender}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-ink-700">{doctor ? doctor.name : '—'}</td>
                  <td className="px-4 py-3 text-ink-700">{facility ? facility.name : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line-soft">
                        <div className="h-full rounded-full bg-brand-600" style={{ width: `${p.progressPercent}%` }} />
                      </div>
                      <span className="text-xs tabular-nums text-ink-500">{p.progressPercent}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={priorityTone(p.priority)}>{p.priority}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-500">{formatDateTime(p.lastUpdate)}</td>
                  <td className="relative px-4 py-3 text-right">
                    <button
                      aria-expanded={openMenu === p.id}
                      onClick={event => {
                        triggerRef.current = event.currentTarget;
                        updatePosition();
                        setOpenMenu(openMenu === p.id ? null : p.id);
                      }}
                      className="rounded-md p-1.5 text-ink-500 hover:bg-line-soft hover:text-ink-900"
                      aria-label={`Actions for ${p.name}`}
                    >
                      <MoreVertical size={16} />
                    </button>
                    {openMenu === p.id && createPortal(
                      <div
                        ref={menuRef}
                        style={position}
                        className="fixed z-40 max-h-[calc(100dvh-16px)] w-48 overflow-y-auto rounded-md border border-line bg-surface shadow-pop"
                      >
                        {[
                          { label: 'View', icon: Eye, action: onView },
                          { label: 'Edit', icon: Pencil, action: onEdit },
                          { label: 'Assign Doctor', icon: Stethoscope, action: onAssignDoctor },
                          { label: 'Assign Facility', icon: Building2, action: onAssignFacility },
                          { label: 'Assign Diet', icon: Utensils, action: onAssignDiet },
                          { label: 'View Progress', icon: Activity, action: onViewProgress },
                        ].filter(item => currentUser?.role !== 'Nurse' || !item.label.startsWith('Assign')).map(({ label, icon: Icon, action }) => (
                          <button
                            key={label}
                            onClick={() => {
                              action(p);
                              setOpenMenu(null);
                            }}
                            className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-ink-700 hover:bg-line-soft"
                          >
                            <Icon size={15} />
                            {label}
                          </button>
                        ))}
                        {currentUser?.role === 'Admin' && <button
                          onClick={() => {
                            onDelete(p);
                            setOpenMenu(null);
                          }}
                          className="flex w-full items-center gap-2.5 border-t border-line px-3.5 py-2.5 text-left text-sm text-critical hover:bg-critical-100"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>}
                      </div>, document.body
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Siren, Stethoscope, Clock, Activity, Building2, Trash2, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import { timeAgo } from '../utils/helpers';
import type { NotificationType } from '../types';

const typeIcon: Record<NotificationType, React.ElementType> = {
  'Emergency Alert': Siren,
  'Doctor Assignment': Stethoscope,
  'Follow-up Reminder': Clock,
  'Progress Update': Activity,
  'Facility Availability': Building2,
};

const typeTone: Record<NotificationType, string> = {
  'Emergency Alert': 'bg-critical-100 text-critical',
  'Doctor Assignment': 'bg-brand-100 text-brand-800',
  'Follow-up Reminder': 'bg-warning-100 text-warning',
  'Progress Update': 'bg-success-100 text-success',
  'Facility Availability': 'bg-line-soft text-ink-700',
};

export default function Notifications() {
  const { notifications, markNotificationRead, markAllNotificationsRead, removeNotification } = useApp();
  const navigate = useNavigate();

  const sorted = [...notifications].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread of ${notifications.length} total`}
        actions={
          unreadCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-700 hover:bg-line-soft"
            >
              <CheckCheck size={16} />
              Mark all as read
            </button>
          )
        }
      />

      {sorted.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up" description="New alerts and updates will appear here." />
      ) : (
        <ul className="space-y-2">
          {sorted.map((n) => {
            const Icon = typeIcon[n.type];
            return (
              <li
                key={n.id}
                className={`flex items-start gap-3 rounded-card border p-4 shadow-panel ${
                  n.read ? 'border-line bg-surface' : 'border-brand-500/30 bg-brand-50'
                }`}
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${typeTone[n.type]}`}>
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.patientId) navigate(`/patients/${n.patientId}`);
                    }}
                    className="text-left"
                  >
                    <p className="text-sm font-medium text-ink-900">{n.title}</p>
                    <p className="mt-0.5 text-sm text-ink-700">{n.message}</p>
                  </button>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-500">
                    <span>{n.type}</span>
                    <span>·</span>
                    <span>{timeAgo(n.time)}</span>
                    {!n.read && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-brand-700">Unread</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  {!n.read && (
                    <button
                      onClick={() => markNotificationRead(n.id)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={() => removeNotification(n.id)}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink-500 hover:bg-critical-100 hover:text-critical"
                    aria-label="Delete notification"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Bell } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function TopBar({ title, onMenuClick }: { title: string; onMenuClick: () => void }) {
  const { currentUser, notifications } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const unread = notifications.filter((n) => !n.read).length;

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/patients?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-md p-2 text-ink-700 hover:bg-line-soft lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold text-ink-900 sm:text-lg">{title}</h1>
        <p className="hidden text-xs text-ink-500 sm:block">{today}</p>
      </div>

      <form onSubmit={submitSearch} className="hidden max-w-xs flex-1 items-center sm:flex">
        <div className="relative w-full">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            aria-label="Search patients"
            placeholder="Search patients…"
            className="w-full rounded-md border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-600 focus:bg-surface focus:ring-1 focus:ring-brand-600"
          />
        </div>
      </form>

      <button
        onClick={() => navigate('/notifications')}
        className="relative rounded-md p-2 text-ink-700 hover:bg-line-soft"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-critical ring-2 ring-surface" />
        )}
      </button>

      <button
        onClick={() => navigate('/settings')}
        className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-line-soft"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
          {currentUser?.avatarInitials}
        </div>
        <span className="hidden text-sm font-medium text-ink-700 md:block">{currentUser?.name}</span>
      </button>
    </header>
  );
}

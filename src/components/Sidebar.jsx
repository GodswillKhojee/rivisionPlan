/**
 * Sidebar — desktop: fixed rail; mobile: slide-in drawer (overlay).
 */
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, ListChecks, Repeat, CalendarDays, BarChart3, Settings, BookOpenCheck, X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'My Tasks', icon: ListChecks },
  { to: '/revisions', label: 'Revisions', icon: Repeat },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function NavLinks({ onNavigate }) {
  return (
    <nav className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`
          }
        >
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-5 pt-5">
      <div className="rounded-xl bg-indigo-600 p-2 text-white shadow-sm">
        <BookOpenCheck size={20} />
      </div>
      <div>
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Revision Manager</div>
        <div className="text-[11px] text-slate-400">Spaced repetition, handled</div>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <Brand />
        <NavLinks />
        <div className="px-5 py-4 text-[11px] text-slate-400 border-t border-slate-200 dark:border-slate-800">
          Review at day 1 · 2 · 7 · 21
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] flex-col bg-white dark:bg-slate-900 shadow-xl flex">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <NavLinks onNavigate={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}

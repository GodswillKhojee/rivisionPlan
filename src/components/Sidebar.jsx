/**
 * Sidebar — desktop: collapsible rail (expanded 256px ↔ icons-only 80px,
 * persisted to localStorage); mobile: slide-in drawer (overlay).
 */
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, ListChecks, Repeat, CalendarDays, BarChart3, Settings,
  BookOpenCheck, X, PanelLeftClose, PanelLeftOpen,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'My Tasks', icon: ListChecks },
  { to: '/revisions', label: 'Revisions', icon: Repeat },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const COLLAPSE_KEY = 'revision-manager-sidebar-collapsed';

/** Read persisted collapse state (SSR/first-paint safe). */
export function isSidebarCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

function NavLinks({ onNavigate, collapsed }) {
  return (
    <nav className={`flex-1 py-4 space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}>
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `flex items-center rounded-lg text-sm font-medium transition-colors ${
              collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
            } ${
              isActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`
          }
        >
          <Icon size={18} className="shrink-0" />
          {!collapsed && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

function Brand({ collapsed }) {
  if (collapsed) {
    return (
      <div className="flex justify-center pt-5 pb-2">
        <div className="rounded-xl bg-indigo-600 p-2 text-white shadow-sm">
          <BookOpenCheck size={20} />
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2.5 px-5 pt-5 pb-2">
      <div className="rounded-xl bg-indigo-600 p-2 text-white shadow-sm shrink-0">
        <BookOpenCheck size={20} />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">Revision Manager</div>
        <div className="text-[11px] text-slate-400 truncate">Spaced repetition, handled</div>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  return (
    <>
      {/* Desktop rail — collapsible */}
      <aside
        className={`hidden lg:flex fixed inset-y-0 left-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30 transition-[width] duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <Brand collapsed={collapsed} />
        <NavLinks collapsed={collapsed} />
        <div className="px-3 py-4 border-t border-slate-200 dark:border-slate-800">
          {!collapsed && (
            <div className="px-2 pb-3 text-[11px] text-slate-400">
              Review at day 1 · 2 · 7 · 21
            </div>
          )}
          <button
            onClick={onToggleCollapse}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] flex-col bg-white dark:bg-slate-900 shadow-xl flex">
            <div className="flex items-center justify-between pr-3">
              <Brand collapsed={false} />
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <NavLinks onNavigate={onClose} collapsed={false} />
          </aside>
        </div>
      )}
    </>
  );
}

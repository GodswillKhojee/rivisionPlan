/**
 * RevisionCard — one revision session as a todo row.
 *
 * STATE DISPLAY:
 *  - Pending, due today → TodoCheckbox (checkable, strikethrough on complete)
 *  - Pending, overdue   → TodoCheckbox (red background, checkable)
 *  - Pending, future    → Scheduled chip (read-only, not yet actionable)
 *  - Completed          → Completed badge + strikethrough (green tint, Undo available)
 */
import { useState } from 'react';
import { StickyNote, CalendarClock, Check, Eye, RotateCcw } from 'lucide-react';
import { TodoCheckbox } from './ui';
import { formatShort, localDateStr } from '../utils/dateUtils';

export default function RevisionCard({ revision, onComplete, onUncomplete, onViewTask }) {
  const task = revision.learning_tasks ?? {};
  const { displayStatus, revision_number, due_date } = revision;
  const todayStr = localDateStr();
  const isFuture = due_date > todayStr;
  const [busy, setBusy] = useState(false);

  const checked = displayStatus === 'completed';
  const actionable = !isFuture && !checked;

  const handleToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (checked) await onUncomplete?.(revision.id);
      else await onComplete?.(revision.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm transition-all ${
        checked
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/5'
          : displayStatus === 'overdue'
            ? 'border-red-200 bg-red-50/60 dark:border-red-500/20 dark:bg-red-500/5'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {checked ? (
            /* Completed revision — show checked state with strikethrough */
            <div className="flex items-start gap-3">
              <span className="flex items-center justify-center h-5 w-5 rounded-full bg-emerald-600 text-white mt-0.5 shrink-0">
                <Check size={12} className="pointer-events-none" />
              </span>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-medium transition-colors ${
                  checked
                    ? 'text-slate-400 dark:text-slate-500 line-through decoration-2 decoration-emerald-500 dark:decoration-emerald-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}>
                  {task.title ?? 'Unknown task'}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`rounded-full px-1.5 py-0.5 font-medium ${
                    checked
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {checked ? 'Completed' : `Rev ${revision_number} of 4`}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{task.category}</span>·
                  <span className="text-slate-500 dark:text-slate-400">{formatShort(due_date)}</span>
                </div>
                {task.notes && (
                  <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    <StickyNote size={13} className="mt-0.5 shrink-0" />
                    {task.notes}
                  </p>
                )}
              </div>
            </div>
          ) : actionable ? (
            /* Pending and actionable: overdue or due today - show checkbox */
            <TodoCheckbox
              checked={checked}
              onChange={handleToggle}
              label={task.title ?? 'Unknown task'}
              sublabel={
                <>
                  <span className={`rounded-full px-1.5 py-0.5 font-medium mr-1.5 ${
                    displayStatus === 'overdue'
                      ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}>
                    {displayStatus === 'overdue' ? 'Overdue' : `Rev ${revision_number} of 4`}
                  </span>
                  <span className="mr-1.5">{task.category}</span>·
                  <span className="ml-1.5">{formatShort(due_date)}</span>
                </>
              }
            />
          ) : (
            /* Future revision — scheduled, not yet actionable */
            <div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {task.title ?? 'Unknown task'}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="rounded-full bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-400 dark:ring-violet-500/20 px-2 py-0.5 font-medium inline-flex items-center gap-1">
                  <CalendarClock size={12} /> Scheduled
                </span>
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium">
                  Rev {revision_number} of 4
                </span>
                <span>·</span>
                <span>Due {formatShort(due_date)}</span>
              </div>
              {task.notes && (
                <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  <StickyNote size={13} className="mt-0.5 shrink-0" />
                  {task.notes}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <button
            onClick={() => onViewTask?.(revision)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400 transition-colors"
            title="View task & revision history"
            aria-label="View task details"
          >
            <Eye size={15} />
          </button>
          {/* Undo button available for all completed revisions */}
          {checked && (
            <button
              onClick={() => onUncomplete?.(revision.id)}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors disabled:opacity-50"
            >
              <RotateCcw size={13} /> Undo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
/**
 * RevisionCard — one revision session as a todo row.
 *
 * RULE: a revision is only actionable when its date has arrived.
 *  - due today or overdue → checkbox (todo style: check = done + strikethrough)
 *  - due in the future    → read-only "Scheduled" chip, no checkbox.
 *    (Prevents manually completing revisions before their date arrives.)
 * Completed revisions show an undo affordance.
 */
import { useState } from 'react';
import { RotateCcw, StickyNote, CalendarClock, Eye } from 'lucide-react';
import { TodoCheckbox } from './ui';
import { formatShort, localDateStr } from '../utils/dateUtils';

export default function RevisionCard({ revision, onComplete, onUncomplete, onViewTask }) {
  const task = revision.learning_tasks ?? {};
  const { displayStatus, revision_number, due_date } = revision;
  const todayStr = localDateStr();
  const isFuture = due_date > todayStr; // read-only until its date arrives
  const [busy, setBusy] = useState(false);

  const checked = displayStatus === 'completed';
  const actionable = !isFuture && !checked; // overdue + due-today (pending) are actionable; completed revisions are read-only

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
          {actionable ? (
            <TodoCheckbox
              checked={checked}
              onChange={handleToggle}
              label={task.title ?? 'Unknown task'}
              sublabel={
                <>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-medium mr-1.5">
                    Rev {revision_number} of 4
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
            </div>
          )}
          {task.notes && (
            <p className="mt-1.5 flex items-start gap-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              <StickyNote size={13} className="mt-0.5 shrink-0" />
              {task.notes}
            </p>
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

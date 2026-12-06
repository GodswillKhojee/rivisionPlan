/**
 * RevisionCard — one revision session row/card.
 * Visual language: completed=green, pending=sky, overdue=red (overdue
 * items stay fully visible until completed — never hidden).
 */
import { Check, RotateCcw, BookOpen, StickyNote } from 'lucide-react';
import { StatusBadge, Button } from './ui';
import { formatShort } from '../utils/dateUtils';

export default function RevisionCard({ revision, onComplete, onUncomplete, onViewTask }) {
  const task = revision.learning_tasks ?? {};
  const { displayStatus, revision_number, due_date } = revision;

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm transition-all ${
        displayStatus === 'completed'
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/5'
          : displayStatus === 'overdue'
            ? 'border-red-200 bg-red-50/60 dark:border-red-500/20 dark:bg-red-500/5'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            onClick={() => onViewTask?.(revision)}
            className="font-semibold text-slate-900 dark:text-slate-100 text-left hover:text-indigo-600 dark:hover:text-indigo-400 truncate block max-w-full"
          >
            {task.title ?? 'Unknown task'}
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium">
              Rev {revision_number} of 4
            </span>
            {task.category && <span>{task.category}</span>}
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

        <div className="flex flex-col items-end gap-2 shrink-0">
          <StatusBadge status={displayStatus} />
          {displayStatus === 'completed' ? (
            <Button variant="ghost" size="sm" onClick={() => onUncomplete?.(revision.id)}>
              <RotateCcw size={14} /> Undo
            </Button>
          ) : (
            <Button size="sm" onClick={() => onComplete?.(revision.id)}>
              <Check size={14} /> Done
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

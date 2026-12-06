/**
 * TaskCard — displays one learning task with category/difficulty chips,
 * notes preview and edit/delete actions.
 */
import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { formatShort } from '../utils/dateUtils';

const DIFFICULTY_STYLES = {
  Easy: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
  Hard: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/20',
};

export default function TaskCard({ task, onEdit, onDelete }) {
  return (
    <div className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 leading-snug">{task.title}</h3>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {onEdit && (
            <button
              onClick={() => onEdit(task)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
              aria-label={`Edit ${task.title}`}
            >
              <Pencil size={15} />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(task)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
              aria-label={`Delete ${task.title}`}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {task.notes && (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 line-clamp-2">{task.notes}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center rounded-full bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-400 dark:ring-indigo-500/20 px-2 py-0.5 text-xs font-medium">
          {task.category}
        </span>
        <span className={`inline-flex items-center rounded-full ring-1 ring-inset px-2 py-0.5 text-xs font-medium ${DIFFICULTY_STYLES[task.difficulty] ?? DIFFICULTY_STYLES.Medium}`}>
          {task.difficulty}
        </span>
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-400">
          <CalendarDays size={13} />
          {formatShort(task.learned_at)}
        </span>
      </div>
    </div>
  );
}

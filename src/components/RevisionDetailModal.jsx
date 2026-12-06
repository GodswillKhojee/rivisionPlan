/**
 * RevisionDetailModal — view the original task behind a revision:
 * title, category, difficulty, notes, and the full 1–4 revision history.
 */
import { useEffect, useState } from 'react';
import { StickyNote, Tag, Signal, CalendarDays } from 'lucide-react';
import { Modal, StatusBadge, Spinner } from './ui';
import { getRevisionsByTask } from '../services/revisionService';
import { formatShort } from '../utils/dateUtils';

export default function RevisionDetailModal({ revision, onClose }) {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');

  const task = revision?.learning_tasks ?? {};
  const taskId = task.id ?? revision?.task_id;

  useEffect(() => {
    if (!taskId) return;
    let cancelled = false;
    setHistory(null);
    setError('');
    getRevisionsByTask(taskId)
      .then((rows) => !cancelled && setHistory(rows))
      .catch((err) => !cancelled && setError(err.message ?? 'Failed to load revision history.'));
    return () => { cancelled = true; };
  }, [taskId]);

  if (!revision) return null;

  return (
    <Modal open={!!revision} onClose={onClose} title="Revision details" wide>
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{task.title ?? 'Unknown task'}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {task.category && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-400 dark:ring-indigo-500/20 px-2 py-0.5 font-medium">
                <Tag size={12} /> {task.category}
              </span>
            )}
            {task.difficulty && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium">
                <Signal size={12} /> {task.difficulty}
              </span>
            )}
            {task.learned_at && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} /> Learned {formatShort(task.learned_at)}
              </span>
            )}
          </div>
        </div>

        {task.notes && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
              <StickyNote size={13} /> Notes
            </div>
            <p className="whitespace-pre-wrap text-sm text-amber-900 dark:text-amber-200">{task.notes}</p>
          </div>
        )}

        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Revision schedule</h4>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {!history && !error && (
            <div className="flex justify-center py-4"><Spinner /></div>
          )}
          {history && (
            <div className="space-y-2">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-slate-400">#{h.revision_number}</span>
                    <span className="text-sm text-slate-700 dark:text-slate-200">Due {formatShort(h.due_date)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {h.status === 'completed' && h.completed_at && (
                      <span className="text-[11px] text-slate-400">
                        done {new Date(h.completed_at).toLocaleDateString()}
                      </span>
                    )}
                    <StatusBadge status={h.displayStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

/**
 * Revisions — all revision sessions grouped by status.
 * Overdue revisions stay visible here until completed (requirement).
 */
import { useMemo, useState } from 'react';
import { Repeat } from 'lucide-react';
import { useRevisions } from '../hooks/useRevisions';
import RevisionCard from '../components/RevisionCard';
import RevisionDetailModal from '../components/RevisionDetailModal';
import { EmptyState, Spinner, ErrorBanner } from '../components/ui';

const TABS = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
];

export default function Revisions() {
  const revHook = useRevisions();
  const [tab, setTab] = useState('overdue');
  const [selected, setSelected] = useState(null);

  const grouped = {
    overdue: revHook.overdue,
    today: revHook.today,
    upcoming: revHook.upcoming,
    completed: revHook.completed,
  };

  const counts = useMemo(
    () => Object.fromEntries(TABS.map(({ key }) => [key, grouped[key].length])),
    [grouped]
  );

  if (revHook.loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const list = grouped[tab];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Revisions</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Overdue revisions never disappear until you complete them.
          </p>
        </div>
      </div>

      <ErrorBanner message={revHook.error} />

      {/* Status tabs */}
      <div className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-slate-100 dark:bg-slate-900 p-1 w-fit max-w-full">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === key
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                key === 'overdue' && counts.overdue > 0
                  ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {counts[key]}
            </span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="mt-6">
          {tab === 'overdue' && (
            <EmptyState icon={Repeat} title="Nothing overdue" message="You're all caught up. Nice." />
          )}
          {tab === 'today' && (
            <EmptyState icon={Repeat} title="Nothing due today" message="Come back tomorrow, or get ahead on upcoming revisions." />
          )}
          {tab === 'upcoming' && (
            <EmptyState icon={Repeat} title="No upcoming revisions" message="Add a learning task to schedule new ones." />
          )}
          {tab === 'completed' && (
            <EmptyState icon={Repeat} title="No completed revisions yet" message="Complete one from Today or Overdue to see it here." />
          )}
        </div>
      ) : (
        <div>
          <div className="mt-6 grid gap-3 lg:grid-cols-2">
            {list.map((r) => (
              <RevisionCard
                key={r.id}
                revision={r}
                onComplete={revHook.completeRevision}
                onUncomplete={revHook.uncompleteRevision}
                onViewTask={setSelected}
              />
            ))}
          </div>
          {tab === 'upcoming' && (
            <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
              Scheduled revisions become checkable on their due date.
            </p>
          )}
        </div>
      )}

      <RevisionDetailModal revision={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

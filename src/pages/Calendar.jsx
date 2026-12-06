/**
 * Calendar — month grid showing learning dates and revision events.
 * Day cell coloring: today ring, weekends tinted. Events per day:
 * learned (indigo), completed (emerald), pending (sky), overdue (red).
 * Click a day → event list → click event → task details.
 */
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { useRevisions } from '../hooks/useRevisions';
import { useTasks } from '../hooks/useTasks';
import RevisionDetailModal from '../components/RevisionDetailModal';
import { Spinner, ErrorBanner, StatusBadge } from '../components/ui';
import { localDateStr, addDays, formatLong } from '../utils/dateUtils';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Build { "YYYY-MM-DD": { learned: [], revisions: [] } } for the month. */
function buildEventMap(revisions, tasks, year, month) {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const map = {};

  const bucketFor = (ds) => {
    if (!ds.startsWith(prefix)) return null;
    return (map[ds] ??= { learned: [], revisions: [] });
  };

  for (const t of tasks) {
    const b = bucketFor(t.learned_at);
    if (b) b.learned.push(t);
  }
  for (const r of revisions) {
    const b = bucketFor(r.due_date);
    if (b) b.revisions.push(r);
  }
  return map;
}

export default function CalendarPage() {
  const revHook = useRevisions();
  const tasksHook = useTasks();
  const todayStr = localDateStr();
  const [ym, setYm] = useState(() => {
    const t = todayStr;
    return { year: Number(t.slice(0, 4)), month: Number(t.slice(5, 7)) - 1 };
  });
  const [selectedDay, setSelectedDay] = useState(null); // "YYYY-MM-DD"
  const [detail, setDetail] = useState(null);

  const { year, month } = ym;

  // Month grid: 42 cells (6 weeks), leading/trailing days from adjacent months.
  const cells = useMemo(() => {
    const first = new Date(Date.UTC(year, month, 1, 12));
    const startOffset = first.getUTCDay(); // 0=Sun
    const gridStart = new Date(first);
    gridStart.setUTCDate(gridStart.getUTCDate() - startOffset);

    const out = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setUTCDate(d.getUTCDate() + i);
      out.push({
        dateStr: d.toISOString().slice(0, 10),
        inMonth: d.getUTCMonth() === month,
      });
    }
    return out;
  }, [year, month]);

  const eventMap = useMemo(
    () => buildEventMap(revHook.revisions, tasksHook.tasks, year, month),
    [revHook.revisions, tasksHook.tasks, year, month]
  );

  const shift = (delta) => {
    setSelectedDay(null);
    setYm(({ year: y, month: m }) => {
      const d = new Date(Date.UTC(y, m + delta, 1, 12));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const loading = revHook.loading || tasksHook.loading;
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const selectedEvents = selectedDay ? eventMap[selectedDay] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Calendar</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Learning dates and revision schedule.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => shift(-1)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[9rem] text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            onClick={() => shift(1)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <ErrorBanner message={revHook.error || tasksHook.error} />

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Month grid */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm overflow-hidden">
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400 py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map(({ dateStr, inMonth }) => {
              const events = eventMap[dateStr];
              const revs = events?.revisions ?? [];
              const hasOverdue = revs.some((r) => r.displayStatus === 'overdue');
              const allDone = revs.length > 0 && revs.every((r) => r.displayStatus === 'completed');
              const isToday = dateStr === todayStr;
              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDay(dateStr)}
                  className={`relative aspect-square min-h-[52px] border-t border-l border-slate-100 dark:border-slate-800 p-1.5 text-left align-top transition-colors ${
                    inMonth ? 'hover:bg-slate-50 dark:hover:bg-slate-800/60' : 'opacity-40'
                  } ${selectedDay === dateStr ? 'bg-indigo-50 dark:bg-indigo-500/10' : ''}`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? 'bg-indigo-600 text-white'
                        : allDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : hasOverdue
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {Number(dateStr.slice(8))}
                  </span>
                  {/* Event dots */}
                  <span className="absolute bottom-1.5 left-1.5 right-1.5 flex flex-wrap gap-0.5">
                    {events?.learned?.length > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" title="Learned" />
                    )}
                    {revs.some((r) => r.displayStatus === 'completed') && (
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Completed revision" />
                    )}
                    {revs.some((r) => r.displayStatus === 'pending') && (
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-500" title="Pending revision" />
                    )}
                    {hasOverdue && <span className="h-1.5 w-1.5 rounded-full bg-red-500" title="Overdue revision" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Day detail panel */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          {!selectedDay && (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <CalendarDays size={22} className="mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-sm text-slate-500 dark:text-slate-400">Select a day to see its events.</p>
            </div>
          )}
          {selectedDay && (
            <>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{formatLong(selectedDay)}</h3>
              {selectedDay === todayStr && (
                <span className="mt-1 inline-block rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 text-[11px] font-medium px-2 py-0.5">
                  Today
                </span>
              )}
              {!selectedEvents || (selectedEvents.learned.length === 0 && selectedEvents.revisions.length === 0) ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No events this day.</p>
              ) : (
                <div className="mt-3 space-y-3 max-h-[420px] overflow-y-auto">
                  {selectedEvents.learned.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500 mb-1.5">Learned</div>
                      {selectedEvents.learned.map((t) => (
                        <div key={t.id} className="rounded-lg bg-indigo-50 dark:bg-indigo-500/10 px-3 py-2 mb-1.5">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.title}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{t.category}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedEvents.revisions.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-500 mb-1.5">Revisions</div>
                      {selectedEvents.revisions.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => setDetail(r)}
                          className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 mb-1.5 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {r.learning_tasks?.title ?? 'Unknown'}
                            </span>
                            <StatusBadge status={r.displayStatus} />
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            Revision {r.revision_number} of 4 · {r.learning_tasks?.category}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <RevisionDetailModal revision={detail} onClose={() => setDetail(null)} />
    </div>
  );
}

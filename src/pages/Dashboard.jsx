/**
 * Dashboard — today-focused overview.
 * Sections are prioritized: Today → Overdue → Upcoming.
 * Stats: totals, daily completion %, learning streak.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, CalendarClock, AlarmClock, CheckCircle2, CalendarRange,
  Percent, Flame, Plus, Inbox,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTasks } from '../hooks/useTasks';
import { useRevisions } from '../hooks/useRevisions';
import StatCard from '../components/StatCard';
import RevisionCard from '../components/RevisionCard';
import AddTaskModal from '../components/AddTaskModal';
import RevisionDetailModal from '../components/RevisionDetailModal';
import { Button, EmptyState, Spinner, ErrorBanner } from '../components/ui';
import { fireDailyReminders } from '../utils/notifications';
import { localDateStr, addDays, formatShort } from '../utils/dateUtils';

/** Consecutive days with ≥1 completion, ending today (or yesterday if
 *  today has none yet — a morning visit shouldn't show streak 0). */
export function computeStreak(revisions, todayStr = localDateStr()) {
  const days = new Set(
    revisions
      .filter((r) => r.status === 'completed' && r.completed_at)
      .map((r) => localDateStr(new Date(r.completed_at)))
  );
  let cursor = days.has(todayStr) ? todayStr : addDays(todayStr, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function Section({ title, count, accent, viewAllTo, children }) {
  return (
    <section className="mt-8 first:mt-0">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <span className={`h-2 w-2 rounded-full ${accent}`} />
          {title}
          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {count}
          </span>
        </h2>
        {viewAllTo && (
          <Link to={viewAllTo} className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
            View all
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const tasksHook = useTasks();
  const revHook = useRevisions();
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState(null);

  const todayStr = localDateStr();
  const yesterdayStr = addDays(todayStr, -1);

  // Daily completion % = completed today / due today-or-overdue-or-completed-today.
  const dailyPercent = useMemo(() => {
    const completedToday = revHook.revisions.filter(
      (r) => r.status === 'completed' && r.completed_at && localDateStr(new Date(r.completed_at)) === todayStr
    ).length;
    const wasDueToday = revHook.revisions.filter(
      (r) => r.due_date === todayStr || (r.status === 'completed' && r.completed_at && localDateStr(new Date(r.completed_at)) === todayStr)
    ).length;
    return wasDueToday === 0 ? null : Math.round((completedToday / wasDueToday) * 100);
  }, [revHook.revisions, todayStr]);

  const streak = useMemo(() => computeStreak(revHook.revisions, todayStr), [revHook.revisions, todayStr]);

  // Once-per-day browser reminder (respects permission state internally).
  useEffect(() => {
    if (!revHook.loading) {
      fireDailyReminders({ dueToday: revHook.today.length, overdue: revHook.overdue.length });
    }
  }, [revHook.loading, revHook.today.length, revHook.overdue.length]);

  const loading = tasksHook.loading || revHook.loading;
  const error = tasksHook.error || revHook.error;

  const upcomingSoon = useMemo(
    () => revHook.upcoming.filter((r) => r.due_date <= addDays(todayStr, 7)),
    [revHook.upcoming, todayStr]
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Hey{user?.email ? `, ${user.email.split('@')[0]}` : ''} 👋
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{formatShort(todayStr)} — here's your revision plan.</p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add task
        </Button>
      </div>

      <ErrorBanner message={error} />

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatCard icon={BookOpen} label="Learning tasks" value={tasksHook.tasks.length} />
        <StatCard icon={CalendarClock} label="Due today" value={revHook.today.length} accent="sky" />
        <StatCard icon={AlarmClock} label="Overdue" value={revHook.overdue.length} accent="red" />
        <StatCard icon={CheckCircle2} label="Completed" value={revHook.completed.length} accent="emerald" />
        <StatCard icon={CalendarRange} label="Upcoming" value={revHook.upcoming.length} accent="violet" />
        <StatCard
          icon={Percent}
          label="Today's progress"
          value={dailyPercent === null ? '—' : `${dailyPercent}%`}
          accent="amber"
        />
        <StatCard icon={Flame} label="Streak" value={`${streak}d`} accent="red" sub={streak === 1 ? '1 day' : `${streak} days`} />
      </div>

      <Section title="Today's revisions" count={revHook.today.length} accent="bg-sky-500" viewAllTo="/revisions">
        {revHook.today.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Nothing due today"
            message="Enjoy the day — or get ahead with an upcoming revision."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {revHook.today.map((r) => (
              <RevisionCard
                key={r.id}
                revision={r}
                onComplete={revHook.completeRevision}
                onUncomplete={revHook.uncompleteRevision}
                onViewTask={setSelected}
              />
            ))}
          </div>
        )}
      </Section>

      {revHook.overdue.length > 0 && (
        <Section title="Overdue" count={revHook.overdue.length} accent="bg-red-500" viewAllTo="/revisions">
          <div className="grid gap-3 lg:grid-cols-2">
            {revHook.overdue.map((r) => (
              <RevisionCard
                key={r.id}
                revision={r}
                onComplete={revHook.completeRevision}
                onUncomplete={revHook.uncompleteRevision}
                onViewTask={setSelected}
              />
            ))}
          </div>
        </Section>
      )}

      <Section title="Next 7 days" count={upcomingSoon.length} accent="bg-violet-500" viewAllTo="/revisions">
        {upcomingSoon.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title="Nothing scheduled this week"
            message="Add a learning task and revisions will appear here."
            action={<Button onClick={() => setShowAdd(true)}><Plus size={16} /> Add task</Button>}
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {upcomingSoon.map((r) => (
              <RevisionCard
                key={r.id}
                revision={r}
                onViewTask={setSelected}
              />
            ))}
          </div>
        )}
      </Section>

      <AddTaskModal open={showAdd} onClose={() => setShowAdd(false)} onSave={tasksHook.createTask} />
      <RevisionDetailModal revision={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

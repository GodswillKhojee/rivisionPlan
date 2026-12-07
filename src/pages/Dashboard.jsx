/**
 * Dashboard — today-focused overview.
 * Sections: Today (learning checkboxes + due revisions) → Overdue.
 * Future revisions are NOT previewed here — they surface on their due date.
 * Stats: totals, daily completion %, learning streak.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, CalendarClock, AlarmClock, CheckCircle2,
  Percent, Flame, Plus, Inbox, AlertCircle,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTasks } from '../hooks/useTasks';
import { useRevisions } from '../hooks/useRevisions';
import StatCard from '../components/StatCard';
import RevisionCard from '../components/RevisionCard';
import AddTaskModal from '../components/AddTaskModal';
import RevisionDetailModal from '../components/RevisionDetailModal';
import { Button, EmptyState, Spinner, ErrorBanner, TodoCheckbox } from '../components/ui';
import { fireDailyReminders } from '../utils/notifications';
import { localDateStr, addDays, formatShort } from '../utils/dateUtils';

/** Consecutive days with ≥1 completion, ending today (or yesterday if
 *  today has none yet — a morning visit shouldn't show streak 0). */
export function computeStreak(revisions, tasks = [], todayStr = localDateStr()) {
  const days = new Set(
    revisions
      .filter((r) => r.status === 'completed' && r.completed_at)
      .map((r) => localDateStr(new Date(r.completed_at)))
  );
  // A checked "learned today" box also counts as activity.
  for (const t of tasks) {
    if (t.studied_at) days.add(t.studied_at);
  }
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

/** A learning task that needs its "learned today" box checked. */
function LearnTodayRow({ task, onToggle, showWarning = false }) {
  const checked = !!task.studied_at;
  return (
    <div
      className={`rounded-xl border p-4 shadow-sm transition-all ${
        checked
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/20 dark:bg-emerald-500/5'
          : showWarning
            ? 'border-amber-200 bg-amber-50/60 dark:border-amber-500/20 dark:bg-amber-500/5'
            : 'border-indigo-200 bg-indigo-50/40 dark:border-indigo-500/20 dark:bg-indigo-500/5'
      }`}
    >
      <TodoCheckbox
        checked={checked}
        onChange={onToggle}
        label={task.title}
        sublabel={
          <>
            <span className={`rounded-full px-1.5 py-0.5 font-medium mr-1.5 ${
              checked
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
            }`}>
              {checked ? 'Completed' : 'Learn today'}
            </span>
            <span className="mr-1.5">{task.category}</span>·
            <span className="ml-1.5">{task.difficulty}</span>
          </>
        }
      />
      {showWarning && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
          <AlertCircle size={12} className="shrink-0" />
          <span>Revision overdue — complete soon</span>
        </div>
      )}
    </div>
  );
}

/** Overdue task row - tasks studied on a past day without completing revision */
function OverdueTaskRow({ task, revision, onToggle, busy }) {
  const studiedDate = task.studied_at;
  const dueDate = revision?.due_date;
  const isOverdueRevision = revision?.status === 'pending' && revision?.displayStatus === 'overdue';

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/60 dark:border-amber-500/20 dark:bg-amber-500/5 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-amber-900 dark:text-amber-100">{task.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
            <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 font-medium">
              {isOverdueRevision ? 'Overdue' : 'Pending'}
            </span>
            {isOverdueRevision ? (
              <span>Revision overdue since {dueDate}</span>
            ) : (
              <span>Studied: {studiedDate}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onToggle?.(task)}
            disabled={busy}
            className="text-amber-700 hover:bg-amber-200 dark:text-amber-300 dark:hover:bg-amber-500/20"
          >
            Complete
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const tasksHook = useTasks();
  const revHook = useRevisions();
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState(null);
  const [studyBusy, setStudyBusy] = useState(null); // task id being toggled

  const todayStr = localDateStr();

  // Tasks whose learning date is today or earlier AND whose "studied" box
  // isn't checked for today → shown as todo rows in Today's box.
  // (A task learned_on a past date that was never studied also shows up —
  //  the learning session itself is a todo until checked.)
  //
  // EXPIRY RULE: A task marked "studied" on a past day without completing
  // its D+1 revision becomes "Overdue" on subsequent days.
  // Tasks studied on a PAST day (not today) are never shown in Today section.
  const learnToday = useMemo(() => {
    return tasksHook.tasks.filter((t) => {
      // Must be a past or today task
      if (t.learned_at > todayStr) return false;
      // If studied on a past date (not today)
      if (t.studied_at && t.studied_at < todayStr) {
        return false; // Past studied tasks go to Overdue section (handled separately)
      }
      // Already marked as studied today = stays in Today as "completed"
      if (t.studied_at === todayStr) return false;
      return true;
    });
  }, [tasksHook.tasks, todayStr]);

  // Tasks that were marked as "studied" TODAY (just completed checkbox).
  // These appear in Today section as already-checked items.
  // Tasks studied on PAST dates are handled separately (overdueTasks).
  const learnedTodayDone = useMemo(
    () => tasksHook.tasks.filter((t) => t.studied_at === todayStr),
    [tasksHook.tasks, todayStr]
  );

  // Tasks that were "studied" on a past day (not today)
  // These are tasks the user started yesterday/last week but never followed up on
  // They should show in Overdue section with warning
  const overdueTasks = useMemo(() => {
    return tasksHook.tasks.filter((t) => {
      // Must be studied on a past date (not today and not null)
      if (!t.studied_at || t.studied_at >= todayStr) return false;
      return true;
    });
  }, [tasksHook.tasks, todayStr]);

  // Daily completion % = (revisions completed today + learned-today boxes checked)
  // / (revisions due today/overdue + unchecked learn-today + checked today).
  const dailyPercent = useMemo(() => {
    const completedToday = revHook.revisions.filter(
      (r) => r.status === 'completed' && r.completed_at && localDateStr(new Date(r.completed_at)) === todayStr
    ).length;
    const wasDueToday = revHook.revisions.filter(
      (r) => r.due_date === todayStr || (r.status === 'completed' && r.completed_at && localDateStr(new Date(r.completed_at)) === todayStr)
    ).length;
    const learnTotal = learnToday.length + learnedTodayDone.length;
    const learnDone = learnedTodayDone.length;
    const denom = wasDueToday + learnTotal;
    if (denom === 0) return null;
    return Math.round(((completedToday + learnDone) / denom) * 100);
  }, [revHook.revisions, learnToday, learnedTodayDone, todayStr]);

  const streak = useMemo(
    () => computeStreak(revHook.revisions, tasksHook.tasks, todayStr),
    [revHook.revisions, tasksHook.tasks, todayStr]
  );

  // Once-per-day browser reminder (respects permission state internally).
  useEffect(() => {
    if (!revHook.loading && !tasksHook.loading) {
      fireDailyReminders({ dueToday: revHook.today.length + learnToday.length, overdue: revHook.overdue.length });
    }
  }, [revHook.loading, tasksHook.loading, revHook.today.length, revHook.overdue.length, learnToday.length]);

  const loading = tasksHook.loading || revHook.loading;
  const error = tasksHook.error || revHook.error;

  const handleToggleStudied = async (task) => {
    setStudyBusy(task.id);
    try {
      const isStudiedToday = task.studied_at === todayStr;
      await tasksHook.setStudied(task.id, isStudiedToday ? null : todayStr);
    } catch (err) {
      // Error surfaces via tasksHook.error; row state rolls back on refetch.
      console.error('Failed to update studied status:', err);
    } finally {
      setStudyBusy(null);
    }
  };

  // Complete D+1 revision for an overdue task
  const handleCompleteOverdue = async (taskId) => {
    setStudyBusy(taskId);
    try {
      // Find the D+1 revision and complete it
      const d1Rev = revHook.revisions.find(
        r => r.task_id === taskId && r.revision_number === 1
      );
      if (d1Rev && d1Rev.status === 'pending') {
        await revHook.completeRevision(d1Rev.id);
      }
    } catch (err) {
      console.error('Failed to complete overdue revision:', err);
    } finally {
      setStudyBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const todayItemsCount = learnToday.length + learnedTodayDone.length + revHook.today.length;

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
        <StatCard icon={BookOpen} label="Learned today" value={learnedTodayDone.length} accent="violet" />
        <StatCard
          icon={Percent}
          label="Today's progress"
          value={dailyPercent === null ? '—' : `${dailyPercent}%`}
          accent="amber"
        />
        <StatCard icon={Flame} label="Streak" value={`${streak}d`} accent="red" sub={streak === 1 ? '1 day' : `${streak} days`} />
      </div>

      {/* TODAY: unchecked learn-today rows + revisions due today + checked learn rows */}
      <Section title="Today" count={todayItemsCount} accent="bg-sky-500" viewAllTo="/revisions">
        {todayItemsCount === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Nothing due today"
            message="Enjoy the day — new tasks will appear here on their revision dates."
          />
        ) : (
          <div className="space-y-3">
            {learnToday.map((t) => (
              <LearnTodayRow
                key={t.id}
                task={t}
                onToggle={() => handleToggleStudied(t)}
              />
            ))}
            {revHook.today.map((r) => (
              <RevisionCard
                key={r.id}
                revision={r}
                onComplete={revHook.completeRevision}
                onUncomplete={revHook.uncompleteRevision}
                onViewTask={setSelected}
              />
            ))}
            {learnedTodayDone.map((t) => {
              // Check if this task has an overdue D+1 revision
              const d1Rev = revHook.revisions.find(r => r.task_id === t.id && r.revision_number === 1);
              const isOverdueTask = d1Rev && d1Rev.status === 'pending' && d1Rev.displayStatus === 'overdue';
              return (
                <LearnTodayRow
                  key={t.id}
                  task={t}
                  onToggle={() => handleToggleStudied(t)}
                  showWarning={isOverdueTask}
                />
              );
            })}
          </div>
        )}
      </Section>

      {/* Overdue tasks: studied on a past day without completing D+1 revision */}
      {overdueTasks.length > 0 && (
        <Section title="Overdue Tasks" count={overdueTasks.length} accent="bg-amber-500" viewAllTo="/revisions">
          <div className="space-y-3">
            {overdueTasks.map((t) => {
              const d1Rev = revHook.revisions.find(r => r.task_id === t.id && r.revision_number === 1);
              return (
                <OverdueTaskRow
                  key={t.id}
                  task={t}
                  revision={d1Rev}
                  onToggle={handleCompleteOverdue}
                  busy={studyBusy === t.id}
                />
              );
            })}
          </div>
        </Section>
      )}

      {revHook.overdue.length > 0 && (
        <Section title="Overdue" count={revHook.overdue.length} accent="bg-red-500" viewAllTo="/revisions">
          <div className="space-y-3">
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

      {/* No "Next 7 days" preview: future revisions surface on their date.
          Planning view lives in Calendar + Revisions → Upcoming. */}

      <AddTaskModal open={showAdd} onClose={() => setShowAdd(false)} onSave={tasksHook.createTask} />
      <RevisionDetailModal revision={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

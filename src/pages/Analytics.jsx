/**
 * Analytics — Recharts visualizations.
 * Weekly activity (14 days), monthly progress (6 months),
 * category distribution (pie), plus headline stats.
 */
import { useMemo } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import { CheckCircle2, Clock, AlarmClock, BookOpen, Target } from 'lucide-react';
import { useRevisions } from '../hooks/useRevisions';
import { useTasks } from '../hooks/useTasks';
import StatCard from '../components/StatCard';
import { Spinner, ErrorBanner, EmptyState } from '../components/ui';
import { localDateStr, addDays, lastNDates } from '../utils/dateUtils';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#0ea5e9', '#a855f7', '#14b8a6'];

export default function Analytics() {
  const revHook = useRevisions();
  const tasksHook = useTasks();

  const todayStr = localDateStr();

  // Headline stats
  const totalTasks = tasksHook.tasks.length;
  const totalCompleted = revHook.completed.length;
  const pendingCount = revHook.today.length + revHook.upcoming.length;
  const overdueCount = revHook.overdue.length;
  const totalRevisions = revHook.revisions.length;
  const completionPercent = totalRevisions === 0 ? 0 : Math.round((totalCompleted / totalRevisions) * 100);

  // NOTE: all useMemo hooks MUST run before any early return — conditional
  // hook execution is a Rules-of-Hooks violation that crashes React
  // (rendered fewer hooks than during the previous render → blank page).
  // Weekly activity: completions per day, last 14 days.
  const weeklyData = useMemo(() => {
    const completionsByDay = {};
    for (const r of revHook.revisions) {
      if (r.status === 'completed' && r.completed_at) {
        const ds = localDateStr(new Date(r.completed_at));
        completionsByDay[ds] = (completionsByDay[ds] ?? 0) + 1;
      }
    }
    return lastNDates(14, todayStr).map(({ dateStr, dayLabel, weekday }) => ({
      day: `${weekday} ${dayLabel}`,
      completed: completionsByDay[dateStr] ?? 0,
    }));
  }, [revHook.revisions, todayStr]);

  // Monthly progress: revisions created (due) vs completed, last 6 months.
  const monthlyData = useMemo(() => {
    const months = [];
    const base = new Date(Date.UTC(
      Number(todayStr.slice(0, 4)),
      Number(todayStr.slice(5, 7)) - 1,
      1, 12
    ));
    for (let i = 5; i >= 0; i--) {
      const d = new Date(base);
      d.setUTCMonth(d.getUTCMonth() - i);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
        due: 0,
        completed: 0,
      });
    }
    const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
    for (const r of revHook.revisions) {
      const dueBucket = byKey[r.due_date.slice(0, 7)];
      if (dueBucket) dueBucket.due++;
      if (r.status === 'completed' && r.completed_at) {
        const cKey = localDateStr(new Date(r.completed_at)).slice(0, 7);
        const cBucket = byKey[cKey];
        if (cBucket) cBucket.completed++;
      }
    }
    return months;
  }, [revHook.revisions, todayStr]);

  // Category distribution of learning tasks.
  const categoryData = useMemo(() => {
    const counts = {};
    for (const t of tasksHook.tasks) {
      const c = t.category || 'Uncategorized';
      counts[c] = (counts[c] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tasksHook.tasks]);

  const error = revHook.error || tasksHook.error;
  const isEmpty = totalRevisions === 0 && totalTasks === 0;

  // Loading gate comes AFTER every hook call (see note above).
  if (revHook.loading || tasksHook.loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const tooltipStyle = {
    backgroundColor: 'var(--color-slate-900, #0f172a)',
    border: 'none',
    borderRadius: '0.5rem',
    color: '#f1f5f9',
    fontSize: '12px',
  };

  if (isEmpty) {
    return (
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Analytics</h2>
        <div className="mt-4">
          <EmptyState
            icon={Target}
            title="No data yet"
            message="Add learning tasks and complete revisions — your progress charts will build up here."
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Analytics</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400">Your learning and revision progress.</p>

      <ErrorBanner message={error} />

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard icon={BookOpen} label="Tasks created" value={totalTasks} />
        <StatCard icon={CheckCircle2} label="Revisions completed" value={totalCompleted} accent="emerald" />
        <StatCard icon={Clock} label="Pending revisions" value={pendingCount} accent="sky" />
        <StatCard icon={AlarmClock} label="Overdue revisions" value={overdueCount} accent="red" />
        <StatCard icon={Target} label="Completion rate" value={`${completionPercent}%`} accent="amber" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Weekly activity */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Weekly learning activity</h3>
          <p className="text-xs text-slate-400 mb-3">Revisions completed per day (last 14 days)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} interval={3} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                <Bar dataKey="completed" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly progress */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Monthly progress</h3>
          <p className="text-xs text-slate-400 mb-3">Revisions due vs completed (last 6 months)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="dueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="doneGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="due" name="Due" stroke="#6366f1" fill="url(#dueGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#22c55e" fill="url(#doneGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category distribution */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Category distribution</h3>
          <p className="text-xs text-slate-400 mb-3">Learning tasks by category</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  label={({ name, value }) => (value / totalTasks > 0.08 ? `${name} (${value})` : null)}
                  labelLine={false}
                >
                  {categoryData.map((entry, i) => (
                    <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

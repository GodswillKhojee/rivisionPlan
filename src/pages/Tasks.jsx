/**
 * Tasks — list, search, filter, add/edit/delete learning tasks.
 */
import { useMemo, useState } from 'react';
import { Plus, Search, ListChecks } from 'lucide-react';
import { useTasks } from '../hooks/useTasks';
import { useRevisions } from '../hooks/useRevisions';
import TaskCard from '../components/TaskCard';
import AddTaskModal from '../components/AddTaskModal';
import { Button, ConfirmDialog, EmptyState, Spinner, ErrorBanner } from '../components/ui';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function Tasks() {
  const { tasks, loading, error, createTask, updateTask, deleteTask } = useTasks();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [actionError, setActionError] = useState('');

  // Categories = presets ∪ whatever the user has actually used.
  const categories = useMemo(() => {
    const used = new Set(tasks.map((t) => t.category).filter(Boolean));
    return ['All', ...used];
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (q && !`${t.title} ${t.notes ?? ''}`.toLowerCase().includes(q)) return false;
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (difficultyFilter !== 'All' && t.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [tasks, query, categoryFilter, difficultyFilter]);

  const handleDelete = async () => {
    if (!deleting) return;
    setActionError('');
    try {
      await deleteTask(deleting.id);
      setDeleting(null);
    } catch (err) {
      setActionError(err.message ?? 'Failed to delete task.');
      setDeleting(null);
    }
  };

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
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">My Tasks</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {tasks.length} learning {tasks.length === 1 ? 'task' : 'tasks'}
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus size={16} /> Add task
        </Button>
      </div>

      <ErrorBanner message={error || actionError} />

      {/* Search + filters */}
      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks and notes…"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        tasks.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={ListChecks}
              title="No learning tasks yet"
              message="Add your first task — a LeetCode problem, a college subject, anything you want to remember."
              action={<Button onClick={() => setShowAdd(true)}><Plus size={16} /> Add task</Button>}
            />
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              icon={Search}
              title="No matches"
              message="Try a different search term or clear the filters."
            />
          </div>
        )
      ) : (
        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      <AddTaskModal
        open={showAdd || !!editing}
        editingTask={editing}
        onClose={() => { setShowAdd(false); setEditing(null); }}
        onSave={async (input) => {
          if (editing) await updateTask(editing.id, input);
          else await createTask(input);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete task"
        message={`Delete "${deleting?.title ?? ''}" and all 4 of its scheduled revisions? This cannot be undone.`}
      />
    </div>
  );
}

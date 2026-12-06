/**
 * AddTaskModal — create or edit a learning task.
 * Categories: preset list + "New category…" free-text option.
 */
import { useEffect, useState } from 'react';
import { Modal, Button, ErrorBanner } from './ui';
import { localDateStr } from '../utils/dateUtils';

export const PRESET_CATEGORIES = [
  'DSA',
  'Development',
  'College',
  'Projects',
  'Interview Preparation',
  'Personal Learning',
];

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const EMPTY = { title: '', notes: '', category: 'DSA', customCategory: '', difficulty: 'Medium', learnedAt: '' };

export default function AddTaskModal({ open, onClose, onSave, editingTask = null }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  // Re-seed the form each time the modal opens (create vs edit).
  useEffect(() => {
    if (!open) return;
    setErrors([]);
    if (editingTask) {
      const isPreset = PRESET_CATEGORIES.includes(editingTask.category);
      setForm({
        title: editingTask.title ?? '',
        notes: editingTask.notes ?? '',
        category: isPreset ? editingTask.category : '__custom',
        customCategory: isPreset ? '' : editingTask.category ?? '',
        difficulty: editingTask.difficulty ?? 'Medium',
        learnedAt: editingTask.learned_at ?? localDateStr(),
      });
    } else {
      setForm({ ...EMPTY, learnedAt: localDateStr() });
    }
  }, [open, editingTask]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const category =
      form.category === '__custom' ? form.customCategory.trim() : form.category;

    const problems = [];
    if (!form.title.trim()) problems.push('Title is required.');
    if (form.title.trim().length > 200) problems.push('Title must be 200 characters or fewer.');
    if (!category) problems.push('Category is required (pick one or create your own).');
    if (!form.learnedAt) problems.push('Learning date is required.');
    setErrors(problems);
    if (problems.length > 0) return;

    setBusy(true);
    try {
      await onSave({
        title: form.title,
        notes: form.notes,
        category,
        difficulty: form.difficulty,
        learnedAt: form.learnedAt,
      });
      onClose();
    } catch (err) {
      setErrors([err.message ?? 'Something went wrong.']);
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    'mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const labelCls = 'block text-sm font-medium text-slate-700 dark:text-slate-300';

  return (
    <Modal open={open} onClose={onClose} title={editingTask ? 'Edit task' : 'Add learning task'} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={errors[0]} />
        <div>
          <label htmlFor="task-title" className={labelCls}>Title *</label>
          <input
            id="task-title"
            type="text"
            value={form.title}
            onChange={set('title')}
            className={inputCls}
            placeholder="e.g. Two Sum — hash map approach"
            maxLength={200}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="task-category" className={labelCls}>Category *</label>
            <select id="task-category" value={form.category} onChange={set('category')} className={inputCls}>
              {PRESET_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__custom">New category…</option>
            </select>
          </div>
          <div>
            <label htmlFor="task-difficulty" className={labelCls}>Difficulty</label>
            <select id="task-difficulty" value={form.difficulty} onChange={set('difficulty')} className={inputCls}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        {form.category === '__custom' && (
          <div>
            <label htmlFor="task-custom-category" className={labelCls}>Custom category name *</label>
            <input
              id="task-custom-category"
              type="text"
              value={form.customCategory}
              onChange={set('customCategory')}
              className={inputCls}
              placeholder="e.g. System Design"
              maxLength={60}
            />
          </div>
        )}

        <div>
          <label htmlFor="task-date" className={labelCls}>Learning date *</label>
          <input
            id="task-date"
            type="date"
            value={form.learnedAt}
            onChange={set('learnedAt')}
            className={inputCls}
          />
          <p className="mt-1 text-xs text-slate-400">
            Revisions are scheduled at +1, +2, +7 and +21 days from this date.
          </p>
        </div>

        <div>
          <label htmlFor="task-notes" className={labelCls}>Notes</label>
          <textarea
            id="task-notes"
            value={form.notes}
            onChange={set('notes')}
            rows={3}
            className={inputCls}
            placeholder="Key ideas, gotchas, links…"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : editingTask ? 'Save changes' : 'Add task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

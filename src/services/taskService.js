/**
 * Task service — all learning_tasks database operations.
 * UI components never talk to Supabase directly; they call these functions
 * (via hooks), keeping data access separate from presentation.
 */
import { supabase } from './supabase';
import { generateRevisionDates } from '../utils/revisionScheduler';
import { localDateStr } from '../utils/dateUtils';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

/**
 * Validate task input. Returns an array of human-readable error strings.
 */
export function validateTaskInput({ title, category, difficulty, learnedAt }) {
  const errors = [];
  if (!title || !title.trim()) {
    errors.push('Title is required.');
  } else if (title.trim().length > 200) {
    errors.push('Title must be 200 characters or fewer.');
  }
  if (!category || !category.trim()) {
    errors.push('Category is required.');
  }
  if (!DIFFICULTIES.includes(difficulty)) {
    errors.push('Difficulty must be Easy, Medium or Hard.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(learnedAt || '')) {
    errors.push('Learning date must be a valid date.');
  }
  return errors;
}

/**
 * Create a learning task and its 4 scheduled revisions.
 *
 * Insert order matters: revisions reference the task, so the task row must
 * exist first. We insert the task with `.select().single()` to get its id,
 * then batch-insert all 4 revisions in one round trip.
 *
 * If the revision insert fails, we delete the just-created task so the user
 * is not left with a task that has no revisions (best-effort compensation).
 */
export async function createTask({ title, notes, category, difficulty, learnedAt }) {
  const errors = validateTaskInput({ title, category, difficulty, learnedAt });
  if (errors.length > 0) {
    throw new Error(errors.join(' '));
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('You must be signed in to create a task.');

  const { data: task, error: taskError } = await supabase
    .from('learning_tasks')
    .insert({
      user_id: user.id,
      title: title.trim(),
      notes: notes?.trim() || null,
      category: category.trim(),
      difficulty,
      learned_at: learnedAt,
    })
    .select()
    .single();

  if (taskError) throw taskError;

  const revisions = generateRevisionDates(learnedAt).map((r) => ({
    task_id: task.id,
    user_id: user.id,
    revision_number: r.revision_number,
    due_date: r.due_date,
    status: 'pending',
  }));

  const { error: revisionError } = await supabase.from('task_revisions').insert(revisions);

  if (revisionError) {
    // Compensate: don't leave a revision-less task behind.
    await supabase.from('learning_tasks').delete().eq('id', task.id);
    throw revisionError;
  }

  return task;
}

/**
 * Fetch all tasks for the signed-in user, newest first.
 * (RLS guarantees only the caller's rows are visible/returned.)
 */
export async function getTasks() {
  const { data, error } = await supabase
    .from('learning_tasks')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Fetch a single task by id (must belong to the user — RLS enforces this).
 */
export async function getTaskById(taskId) {
  const { data, error } = await supabase
    .from('learning_tasks')
    .select('*')
    .eq('id', taskId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update editable fields of a task.
 * Note: `learned_at` changes do NOT reschedule existing revisions — the
 * schedule is generated once at creation time, and moving the learning date
 * would silently rewrite revision history. (Changing a due plan is a
 * deliberate future feature, not a side effect of editing.)
 */
export async function updateTask(taskId, { title, notes, category, difficulty, learnedAt }) {
  const errors = validateTaskInput({ title, category, difficulty, learnedAt });
  if (errors.length > 0) {
    throw new Error(errors.join(' '));
  }

  const { data, error } = await supabase
    .from('learning_tasks')
    .update({
      title: title.trim(),
      notes: notes?.trim() || null,
      category: category.trim(),
      difficulty,
      learned_at: learnedAt,
    })
    .eq('id', taskId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete a task. Revisions are removed automatically by
 * ON DELETE CASCADE on task_revisions.task_id.
 */
export async function deleteTask(taskId) {
  const { error } = await supabase.from('learning_tasks').delete().eq('id', taskId);
  if (error) throw error;
  return true;
}

/**
 * Mark the learning session (day 0) as done for today.
 * This is the checkbox item in "Today's revisions" for a newly added task —
 * distinct from the four D+1/2/7/21 revisions.
 * Returns the updated task row.
 */
export async function markTaskStudied(taskId, dateStr = localDateStr()) {
  const { data, error } = await supabase
    .from('learning_tasks')
    .update({ studied_at: dateStr })
    .eq('id', taskId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Undo the "studied today" checkbox — clears studied_at. */
export async function markTaskUnstudied(taskId) {
  const { data, error } = await supabase
    .from('learning_tasks')
    .update({ studied_at: null })
    .eq('id', taskId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Revision service — all task_revisions database operations + the
 * pending/overdue/completed status derivation.
 *
 * DESIGN: the database stores status as only 'pending' | 'completed'.
 * "Overdue" is DERIVED at read time (due_date < local today && pending).
 * This is what guarantees:
 *   - the original due_date is never mutated,
 *   - overdue revisions are never auto-hidden or auto-deleted,
 *   - completing one revision never cascades to other revisions.
 */
import { supabase } from './supabase';
import { localDateStr } from '../utils/dateUtils';

/** Select snippet: revision columns + the parent task fields we display. */
const REVISION_SELECT =
  '*, learning_tasks(id, title, category, difficulty, learned_at, notes)';

/** Attach displayStatus ('pending' | 'overdue' | 'completed') to a revision. */
export function withDisplayStatus(revision, todayStr = localDateStr()) {
  if (revision.status === 'completed') {
    return { ...revision, displayStatus: 'completed' };
  }
  const today = todayStr ?? localDateStr();
  const isOverdue = revision.due_date < today; // YYYY-MM-DD lexicographic compare
  return { ...revision, displayStatus: isOverdue ? 'overdue' : 'pending' };
}

/** Map a list of revisions through withDisplayStatus. */
export function withDisplayStatuses(revisions, todayStr = localDateStr()) {
  return (revisions ?? []).map((r) => withDisplayStatus(r, todayStr));
}

/**
 * Fetch revisions (optionally filtered by due-date range and/or task ids),
 * each joined with its parent task, ordered by due date.
 */
export async function getRevisions({ from, to, taskIds } = {}) {
  let query = supabase.from('task_revisions').select(REVISION_SELECT);

  if (from) query = query.gte('due_date', from);
  if (to) query = query.lte('due_date', to);
  if (taskIds?.length) query = query.in('task_id', taskIds);

  const { data, error } = await query.order('due_date', { ascending: true });
  if (error) throw error;

  return withDisplayStatuses(data);
}

/** Fetch a single revision (with its task embedded) by id. */
export async function getRevisionById(id) {
  const { data, error } = await supabase
    .from('task_revisions')
    .select(REVISION_SELECT)
    .eq('id', id)
    .single();

  if (error) throw error;
  return withDisplayStatus(data);
}

/** All revisions of one task, ordered 1..4. */
export async function getRevisionsByTask(taskId) {
  const { data, error } = await supabase
    .from('task_revisions')
    .select('*')
    .eq('task_id', taskId)
    .order('revision_number', { ascending: true });

  if (error) throw error;
  return withDisplayStatuses(data);
}

/**
 * Mark one revision completed. Sets completed_at to now; does NOT touch
 * the due_date or any other revision.
 */
export async function completeRevision(revisionId) {
  const { data, error } = await supabase
    .from('task_revisions')
    .update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', revisionId)
    .select()
    .single();

  if (error) throw error;
  return withDisplayStatus(data);
}

/** Undo a completion — back to pending, completed_at cleared. */
export async function uncompleteRevision(revisionId) {
  const { data, error } = await supabase
    .from('task_revisions')
    .update({ status: 'pending', completed_at: null })
    .eq('id', revisionId)
    .select()
    .single();

  if (error) throw error;
  return withDisplayStatus(data);
}

/** Delete a single revision record (rare; used for manual cleanup). */
export async function deleteRevision(revisionId) {
  const { error } = await supabase.from('task_revisions').delete().eq('id', revisionId);
  if (error) throw error;
  return true;
}

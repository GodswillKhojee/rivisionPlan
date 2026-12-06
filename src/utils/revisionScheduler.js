/**
 * Revision scheduling algorithm.
 *
 * For a learning date D, the spaced-repetition schedule is:
 *   Revision 1 = D + 1 day
 *   Revision 2 = D + 2 days
 *   Revision 3 = D + 7 days
 *   Revision 4 = D + 21 days
 *
 * Pure function — no database or React dependencies, so it is trivially
 * testable and reusable (e.g. a future backend trigger or CLI could use it).
 */
import { addDays } from './dateUtils';

/** Day offsets from the learning date for each of the 4 revisions. */
export const REVISION_OFFSETS = [1, 2, 7, 21];

/**
 * Generate the 4 revision records for a learning date.
 *
 * @param {string} learnedAt - learning date as "YYYY-MM-DD"
 * @returns {Array<{revision_number: number, due_date: string}>}
 */
export function generateRevisionDates(learnedAt) {
  return REVISION_OFFSETS.map((offset, i) => ({
    revision_number: i + 1,
    due_date: addDays(learnedAt, offset),
  }));
}

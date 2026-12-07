/**
 * useRevisions — revision list + completion actions, with memoized
 * groupings (today / overdue / upcoming / completed) derived once per data
 * or date change, not per render.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as revisionService from '../services/revisionService';
import { localDateStr } from '../utils/dateUtils';

export function useRevisions() {
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await revisionService.getRevisions();
      setRevisions(data ?? []);
    } catch (err) {
      setError(err.message ?? 'Failed to load revisions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const completeRevision = useCallback(async (revisionId) => {
    // Optimistic update for snappy UX; refetch reconciles with the server.
    setRevisions((prev) =>
      prev.map((r) =>
        r.id === revisionId
          ? { ...r, status: 'completed', completed_at: new Date().toISOString() }
          : r
      )
    );
    try {
      await revisionService.completeRevision(revisionId);
      await refresh();
    } catch (err) {
      await refresh(); // roll back to server truth
      throw err;
    }
  }, [refresh]);

  const uncompleteRevision = useCallback(async (revisionId) => {
    setRevisions((prev) =>
      prev.map((r) =>
        r.id === revisionId ? { ...r, status: 'pending', completed_at: null } : r
      )
    );
    try {
      await revisionService.uncompleteRevision(revisionId);
      await refresh();
    } catch (err) {
      await refresh();
      throw err;
    }
  }, [refresh]);

  // Re-derive groupings when the data changes or the calendar day rolls over.
  const todayStr = localDateStr();

  const { today, overdue, upcoming, completed } = useMemo(() => {
    const t = { today: [], overdue: [], upcoming: [], completed: [] };
    for (const r of revisions) {
      // Completed revisions whose due_date is today stay in "today" list
      // (they were due today and are marked complete, but still visible)
      if (r.displayStatus === 'completed' && r.due_date === todayStr) t.today.push(r);
      // Completed revisions with past/future due dates go to completed
      else if (r.displayStatus === 'completed') t.completed.push(r);
      // Overdue pending revisions
      else if (r.displayStatus === 'overdue') t.overdue.push(r);
      // Due today pending revisions
      else if (r.due_date === todayStr) t.today.push(r);
      else t.upcoming.push(r);
    }
    return t;
  }, [revisions, todayStr]);

  return {
    revisions, loading, error, refresh,
    completeRevision, uncompleteRevision,
    today, overdue, upcoming, completed,
  };
}

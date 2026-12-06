/**
 * useTasks — task list + CRUD, with loading/error state.
 * Wraps taskService so components never touch Supabase directly.
 */
import { useCallback, useEffect, useState } from 'react';
import * as taskService from '../services/taskService';

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await taskService.getTasks();
      setTasks(data ?? []);
    } catch (err) {
      setError(err.message ?? 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createTask = useCallback(async (input) => {
    const task = await taskService.createTask(input);
    await refresh(); // re-fetch so revisions created alongside stay in sync
    return task;
  }, [refresh]);

  const updateTask = useCallback(async (taskId, input) => {
    const task = await taskService.updateTask(taskId, input);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? task : t)));
    return task;
  }, []);

  const deleteTask = useCallback(async (taskId) => {
    await taskService.deleteTask(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }, []);

  /** Check/uncheck the "learned today" box. Pass dateStr to set, null to clear. */
  const setStudied = useCallback(async (taskId, dateStr) => {
    const updated = dateStr
      ? await taskService.markTaskStudied(taskId, dateStr)
      : await taskService.markTaskUnstudied(taskId);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    return updated;
  }, []);

  return { tasks, loading, error, refresh, createTask, updateTask, deleteTask, setStudied };
}

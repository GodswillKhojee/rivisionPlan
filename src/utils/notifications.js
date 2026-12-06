/**
 * Browser notifications for revision reminders.
 *
 * Design: these are client-side reminders fired while the app is open.
 * The `buildDailyNotifications` function is a pure seam — a future
 * scheduled push system (e.g. Supabase cron + edge function + web push)
 * can reuse the same message-building logic.
 */
import { localDateStr } from './dateUtils';

export const PERMISSION = {
  UNSUPPORTED: 'unsupported',
  DEFAULT: 'default',
  GRANTED: 'granted',
  DENIED: 'denied',
};

/** True if the browser supports the Notifications API at all. */
export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Current permission: 'granted' | 'denied' | 'default' | 'unsupported'. */
export function getPermission() {
  if (!notificationsSupported()) return PERMISSION.UNSUPPORTED;
  return Notification.permission;
}

/** Request permission from the user. Resolves to the resulting state. */
export async function requestPermission() {
  if (!notificationsSupported()) return PERMISSION.UNSUPPORTED;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Show a notification if permitted. Silent no-op otherwise. */
export function showNotification(title, body) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  try {
    new Notification(title, { body, icon: '/vite.svg' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Build the reminder messages for today. Pure — exported for testing and
 * future reuse by a push scheduler.
 *
 * @param {{dueToday: number, overdue: number}} counts
 * @returns {Array<{title: string, body: string}>}
 */
export function buildDailyNotifications({ dueToday, overdue }) {
  const messages = [];
  if (dueToday > 0) {
    messages.push({
      title: `${dueToday} revision${dueToday === 1 ? '' : 's'} due today`,
      body: 'Keep your streak alive — complete them before the day ends.',
    });
  }
  if (overdue > 0) {
    messages.push({
      title: `${overdue} revision${overdue === 1 ? '' : 's'} overdue`,
      body: 'These are still waiting for you. Clear them when you can.',
    });
  }
  return messages;
}

const LAST_NOTIFIED_KEY = 'revision-manager-last-notified';

/**
 * Fire the once-per-day dashboard reminders. Throttled via localStorage so
 * navigating around the app doesn't spam the user.
 */
export function fireDailyReminders({ dueToday, overdue }) {
  const today = localDateStr();
  if (localStorage.getItem(LAST_NOTIFIED_KEY) === today) return;
  if (Notification.permission !== 'granted') return;

  const messages = buildDailyNotifications({ dueToday, overdue });
  for (const m of messages) showNotification(m.title, m.body);
  localStorage.setItem(LAST_NOTIFIED_KEY, today);
}

/** Send a test notification (Settings page). */
export function sendTestNotification() {
  return showNotification(
    'Notifications are working 🎉',
    "You'll get a daily reminder about revisions due today and overdue ones."
  );
}

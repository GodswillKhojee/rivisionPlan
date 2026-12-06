/**
 * Settings — theme, notifications, account, schedule reference.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Moon, Sun, Bell, BellOff, LogOut, BookOpenCheck, Monitor,
  BellRing, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { signOut } from '../services/authService';
import {
  notificationsSupported, getPermission, requestPermission, sendTestNotification,
} from '../utils/notifications';
import { Button } from '../components/ui';

function Section({ title, icon: Icon, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
        <Icon size={16} className="text-indigo-500" /> {title}
      </h3>
      {children}
    </div>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [permission, setPermission] = useState(getPermission());
  const [enabled, setEnabled] = useState(
    () => localStorage.getItem('revision-manager-notifications') !== 'off'
  );
  const [testSent, setTestSent] = useState(false);

  // Re-check permission when the page regains focus (user may have changed
  // it in the browser site settings).
  useEffect(() => {
    const onFocus = () => setPermission(getPermission());
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const handleEnableNotifications = async () => {
    const result = await requestPermission();
    setPermission(result);
    if (result === 'granted') {
      setEnabled(true);
      localStorage.setItem('revision-manager-notifications', 'on');
    }
  };

  const toggleNotifications = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem('revision-manager-notifications', next ? 'on' : 'off');
  };

  const handleTest = () => {
    const shown = sendTestNotification();
    setTestSent(shown);
    setTimeout(() => setTestSent(false), 3000);
  };

  const permissionLabels = {
    granted: { text: 'Allowed', cls: 'text-emerald-600 dark:text-emerald-400' },
    denied: { text: 'Blocked in browser', cls: 'text-red-600 dark:text-red-400' },
    default: { text: 'Not asked yet', cls: 'text-amber-600 dark:text-amber-400' },
    unsupported: { text: 'Not supported in this browser', cls: 'text-slate-500' },
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Settings</h2>
      <p className="text-sm text-slate-500 dark:text-slate-400">Make the app yours.</p>

      <div className="mt-4 space-y-4">
        <Section title="Appearance" icon={theme === 'dark' ? Moon : Sun}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-700 dark:text-slate-200">Dark mode</div>
              <div className="text-xs text-slate-400">Follows your system preference by default.</div>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative h-6 w-11 rounded-full transition-colors ${theme === 'dark' ? 'bg-indigo-600' : 'bg-slate-300'}`}
              aria-label="Toggle dark mode"
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  theme === 'dark' ? 'translate-x-[22px]' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </Section>

        <Section title="Notifications" icon={enabled ? Bell : BellOff}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm text-slate-700 dark:text-slate-200">Daily reminders</div>
                <div className="text-xs text-slate-400">
                  A once-a-day note about revisions due today and overdue ones.
                </div>
              </div>
              {notificationsSupported() && permission === 'granted' && (
                <button
                  onClick={toggleNotifications}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${enabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  aria-label="Toggle notifications"
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-[22px]' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Permission: <span className={permissionLabels[permission]?.cls}>{permissionLabels[permission]?.text}</span>
              </span>
              <div className="flex gap-2">
                {notificationsSupported() && permission !== 'granted' && (
                  <Button size="sm" variant="secondary" onClick={handleEnableNotifications}>
                    <BellRing size={14} /> Enable
                  </Button>
                )}
                {permission === 'granted' && (
                  <Button size="sm" variant="secondary" onClick={handleTest}>
                    Send test
                  </Button>
                )}
              </div>
            </div>
            {testSent && <div className="text-xs text-emerald-600 dark:text-emerald-400">Test notification sent!</div>}
            {permission === 'denied' && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Blocked? Click the lock/site icon in your browser's address bar to allow notifications for this site.
              </div>
            )}
          </div>
        </Section>

        <Section title="Revision schedule" icon={BookOpenCheck}>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
            Every task automatically gets four revisions, spaced for retention:
          </p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { n: 1, d: '+1 day' },
              { n: 2, d: '+2 days' },
              { n: 3, d: '+7 days' },
              { n: 4, d: '+21 days' },
            ].map(({ n, d }) => (
              <div key={n} className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-2.5 text-center">
                <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400">#{n}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{d}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Account" icon={ShieldCheck}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm text-slate-700 dark:text-slate-200">{user?.email}</div>
              <div className="text-xs text-slate-400">
                User ID: <span className="font-mono">{user?.id?.slice(0, 8)}…</span>
              </div>
            </div>
            <Button
              variant="danger"
              onClick={async () => {
                await signOut();
                navigate('/login');
              }}
            >
              <LogOut size={14} /> Sign out
            </Button>
          </div>
        </Section>
      </div>
    </div>
  );
}

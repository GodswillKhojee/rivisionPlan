/**
 * Theme hook — light/dark mode.
 * Stores preference in localStorage; falls back to the OS preference.
 * Toggles the `dark` class on <html>, which the Tailwind variant in
 * index.css keys off.
 */
import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'revision-manager-theme';

function getInitialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(
    () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    []
  );

  return { theme, toggleTheme };
}

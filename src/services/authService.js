/**
 * Auth service — thin wrappers around Supabase Auth.
 * UI never imports supabase directly; it goes through services.
 */
import { supabase } from './supabase';

/** Create a new account. Returns { data, error } from Supabase. */
export function signUp(email, password) {
  return supabase.auth.signUp({ email: email.trim(), password });
}

/** Sign in with email + password. Returns { data, error }. */
export function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

/** Sign out the current session. */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Currently signed-in user or null. */
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

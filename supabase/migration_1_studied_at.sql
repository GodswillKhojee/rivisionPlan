-- Migration 1: add `studied_at` to learning_tasks
--
-- WHY: a newly added task must appear in *today's* todo list as an unchecked
-- item ("learning session"). Checking it records the day the user actually
-- studied the topic. This is day 0 of the spaced-repetition schedule —
-- distinct from learned_at (the planned learning date) and from the four
-- D+1/2/7/21 revisions.
--
-- Safe to run on an existing project; idempotent.
-- Run this in the Supabase SQL Editor.

ALTER TABLE public.learning_tasks ADD COLUMN IF NOT EXISTS studied_at DATE;

CREATE INDEX IF NOT EXISTS idx_learning_tasks_studied_at
    ON public.learning_tasks(user_id, studied_at);

-- Revision Manager Database Schema
-- Run this script in your Supabase SQL Editor

-- 1. Create learning_tasks table
CREATE TABLE IF NOT EXISTS public.learning_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    notes TEXT,
    category TEXT NOT NULL DEFAULT 'General',
    difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')) DEFAULT 'Medium',
    learned_at DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create task_revisions table
CREATE TABLE IF NOT EXISTS public.task_revisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES public.learning_tasks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    revision_number INTEGER NOT NULL CHECK (revision_number BETWEEN 1 AND 4),
    due_date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'completed')) DEFAULT 'pending',
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_task_revision_number UNIQUE (task_id, revision_number)
);

-- 3. Create Indexes for performance
CREATE INDEX IF NOT EXISTS idx_learning_tasks_user_id ON public.learning_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_tasks_category ON public.learning_tasks(user_id, category);
CREATE INDEX IF NOT EXISTS idx_task_revisions_user_due_status ON public.task_revisions(user_id, due_date, status);
CREATE INDEX IF NOT EXISTS idx_task_revisions_task_id ON public.task_revisions(task_id);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.learning_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_revisions ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for learning_tasks
CREATE POLICY "Users can select their own learning_tasks"
    ON public.learning_tasks FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own learning_tasks"
    ON public.learning_tasks FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own learning_tasks"
    ON public.learning_tasks FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own learning_tasks"
    ON public.learning_tasks FOR DELETE
    USING (auth.uid() = user_id);

-- 6. RLS Policies for task_revisions
CREATE POLICY "Users can select their own task_revisions"
    ON public.task_revisions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own task_revisions"
    ON public.task_revisions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own task_revisions"
    ON public.task_revisions FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own task_revisions"
    ON public.task_revisions FOR DELETE
    USING (auth.uid() = user_id);

-- 7. Grant API roles table access (RLS still scopes rows to the owner).
-- Required because tables created via the SQL editor may not inherit
-- Supabase's default privileges for anon/authenticated/service_role.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON public.learning_tasks TO anon, authenticated, service_role;
GRANT ALL ON public.task_revisions TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

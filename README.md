# Revision Manager

A full-stack, spaced-repetition web application designed to help learners retain what they study — whether that's LeetCode problems, DSA patterns, college subjects, system design concepts, or personal projects.

Built with **React + Vite + Tailwind CSS v4 + Supabase (PostgreSQL, Auth, RLS)**.

---

## Table of Contents

1. [The Problem It Solves](#the-problem-it-solves)
2. [Spaced Repetition Algorithm (The 1-2-7-21 Rule)](#spaced-repetition-algorithm-the-1-2-7-21-rule)
3. [Architecture & Design Principles](#architecture--design-principles)
4. [Tech Stack & Why Each Tool Was Chosen](#tech-stack--why-each-tool-was-chosen)
5. [Database Design & Security](#database-design--security)
6. [Critical Business Rules & Edge Cases](#critical-business-rules--edge-cases)
7. [Project Structure](#project-structure)
8. [Setup & Running Locally](#setup--running-locally)
9. [Feature Walkthrough](#feature-walkthrough)
10. [Troubleshooting & FAQ](#troubleshooting--faq)

---

## The Problem It Solves

When people learn complex technical topics (algorithms, languages, system architectures), they experience the **Ebbinghaus Forgetting Curve**: within 24 hours, up to 70% of new information is forgotten unless actively reviewed.

Most to-do apps fail for learning because:
- A task is marked "done" once and disappears.
- They have no concept of multi-stage spaced review.
- When you miss a review date, apps either delete it, roll it forward (destroying the historical timeline), or cascade it into a mess.

**Revision Manager** treats every learning event as the root of an **interval review tree**. When you learn a topic once, the app automatically orchestrates four spaced revisions at scientifically proven retention intervals.

---

## Spaced Repetition Algorithm (The 1-2-7-21 Rule)

Whenever a user adds a learning task with a `learned_at` date $D$, the system immediately generates **exactly four immutable review checkpoints**:

$$\text{Revision 1} = D + 1 \text{ day} \quad (\text{halts the sharpest initial drop})$$
$$\text{Revision 2} = D + 2 \text{ days} \quad (\text{solidifies short-term recall})$$
$$\text{Revision 3} = D + 7 \text{ days} \quad (\text{transitions to medium-term memory})$$
$$\text{Revision 4} = D + 21 \text{ days} \quad (\text{cements long-term retention})$$

### Concrete Example
If you learn **"Dynamic Programming — 0/1 Knapsack"** on **December 4, 2026**:
- **Revision 1**: December 5, 2026
- **Revision 2**: December 6, 2026
- **Revision 3**: December 11, 2026
- **Revision 4**: December 25, 2026

### Why this algorithm is pure and isolated
All calculations live in `src/utils/revisionScheduler.js` as pure functions:
- Inputs: a date string (`"YYYY-MM-DD"`)
- Outputs: an array of 4 objects `[{ revision_number: 1..4, due_date: "YYYY-MM-DD" }]`
- **Zero side effects**: pure functions are trivially unit-tested, have no timezone drift, and never depend on network or database state.

---

## Architecture & Design Principles

The application is structured in **strict unidirectional layers**:

```
┌─────────────────────────────────────────────────────────┐
│                   Presentation Layer                    │
│   Pages (Dashboard, Tasks, Revisions, Calendar, etc.)   │
│   Components (Cards, Modals, Badges, Charts)            │
└───────────────────────────▲─────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────┐
│                       State Layer                       │
│   Custom React Hooks (useAuth, useTasks, useRevisions)  │
│   - Optimistic UI updates                               │
│   - Memoized derived state (overdue / today / upcoming) │
└───────────────────────────▲─────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────┐
│                      Service Layer                      │
│   authService, taskService, revisionService             │
│   - Pure async functions talking to Supabase            │
│   - Input validation before network calls               │
│   - Compensation rollbacks on partial failures          │
└───────────────────────────▲─────────────────────────────┘
                            │
┌───────────────────────────┴─────────────────────────────┐
│                 Supabase & PostgreSQL                   │
│   Row Level Security (RLS) + Cascade Deletions + Auth   │
└─────────────────────────────────────────────────────────┘
```

### Key Principles Followed

1. **DB Operations Strictly Separated from UI**: React components never call `supabase.from(...)` directly. They call custom hooks, which call services. Components only care about rendering data and dispatching user intents.
2. **Validate Before Network**: Form inputs (title lengths, date formats, difficulty enums) are validated in JavaScript *before* firing network requests, saving round trips and providing instant feedback.
3. **Compensation Rollbacks**: In `taskService.createTask`, creating a task requires two operations: inserting the parent `learning_tasks` row, then inserting the 4 `task_revisions` rows. If the revision batch fails, the newly created parent task is immediately deleted via a compensation call, preventing orphan records.
4. **Optimistic Updates**: Marking a revision as complete updates the UI state immediately, then reconciles with the database in the background. If the request fails, the UI rolls back cleanly.

---

## Tech Stack & Why Each Tool Was Chosen

| Technology | Role | Why It Was Chosen |
|---|---|---|
| **React 19** | UI Library | Component-driven architecture, fast declarative rendering, vast ecosystem. |
| **Vite** | Build Tool & Dev Server | Near-instant cold start, lightning-fast Hot Module Replacement (HMR) via native ES modules. |
| **Tailwind CSS v4** | Styling | Latest Tailwind release with CSS-first configuration (`@import "tailwindcss"`), zero runtime overhead, unified dark mode using `@custom-variant dark`. |
| **Supabase** | Backend-as-a-Service | Provides managed PostgreSQL, built-in secure JWT Authentication, auto-generated REST APIs, and native Row Level Security (RLS) without needing a custom Express/Node backend. |
| **PostgreSQL** | Relational Database | Strict relational guarantees, foreign-key cascades, check constraints, and native date types matching our `"YYYY-MM-DD"` model. |
| **React Router v7** | Client Routing | Declarative nested routing, layout routes (Sidebar/Navbar shell), and clean auth redirection via protected route guards. |
| **Recharts** | Data Visualization | Composable, declarative SVG charts built specifically for React, highly responsive with animated transitions. |
| **Lucide React** | Icons | Clean, consistent, tree-shakeable SVG icon set with a minimal footprint. |
| **HTML5 Notifications API** | Push Reminders | Native browser notifications requiring zero external dependencies or paid push services, with a clean seam ready for Web Push. |

---

## Database Design & Security

The database schema is defined in `supabase/schema.sql`.

### Tables

```
                    ┌─────────────────────────┐
                    │       auth.users        │
                    │   (Managed by Supabase) │
                    └────────────┬────────────┘
                                 │ 1
                                 │
                                 │ N (ON DELETE CASCADE)
                    ┌────────────▼────────────┐
                    │     learning_tasks      │
                    ├─────────────────────────┤
                    │ id (UUID, PK)           │
                    │ user_id (UUID, FK)      │
                    │ title (TEXT)            │
                    │ notes (TEXT)            │
                    │ category (TEXT)         │
                    │ difficulty (Easy/M/H)   │
                    │ learned_at (DATE)       │
                    │ created_at (TIMESTAMPTZ)│
                    └────────────┬────────────┘
                                 │ 1
                                 │
                                 │ N (ON DELETE CASCADE)
                    ┌────────────▼────────────┐
                    │     task_revisions      │
                    ├─────────────────────────┤
                    │ id (UUID, PK)           │
                    │ task_id (UUID, FK)      │
                    │ user_id (UUID, FK)      │
                    │ revision_number (1..4)  │
                    │ due_date (DATE)         │
                    │ status (pending/done)   │
                    │ completed_at (TIMESTAMP)│
                    │ created_at (TIMESTAMPTZ)│
                    └─────────────────────────┘
```

### Table Integrity Constraints
- `difficulty CHECK (difficulty IN ('Easy', 'Medium', 'Hard'))`
- `revision_number CHECK (revision_number BETWEEN 1 AND 4)`
- `status CHECK (status IN ('pending', 'completed'))`
- `UNIQUE(task_id, revision_number)`: guarantees a task can never have duplicate revisions for the same interval.

### Row Level Security (RLS)
Security is enforced at the database engine level, not in client code. Even if a malicious user alters client JavaScript to request all tasks, PostgreSQL rejects the query unless the row belongs to the authenticated user:

```sql
-- Applied to SELECT, INSERT, UPDATE, DELETE on both tables:
CREATE POLICY "Users can access their own tasks"
    ON public.learning_tasks FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
```

### Grants for Supabase API Roles
PostgreSQL requires explicit table grants for the roles used by Supabase's PostgREST layer:
```sql
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON public.learning_tasks TO anon, authenticated, service_role;
GRANT ALL ON public.task_revisions TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
```

---

## Critical Business Rules & Edge Cases

### 1. Overdue is Derived at Read Time, Never Stored
* **The Pitfall**: Storing `"overdue"` in the database requires background cron jobs or midnight daemons to flip statuses from `"pending"` to `"overdue"`. If the cron fails, data is wrong.
* **Our Solution**: The database only stores `'pending'` or `'completed'`. A helper function `withDisplayStatus(revision, todayStr)` computes the status dynamically:
  $$\text{displayStatus} = \begin{cases} \text{'completed'} & \text{if } status = \text{'completed'} \\ \text{'overdue'} & \text{if } due\_date < today \\ \text{'pending'} & \text{otherwise} \end{cases}$$
* **Guarantees**:
  - Original due dates are **never mutated**.
  - Overdue revisions are **never hidden or auto-deleted**.
  - No background cron jobs needed.

### 2. Timezone Correctness (Date Strings & Noon-UTC Math)
* **The Pitfall**: JavaScript's `new Date("2026-12-04")` parses as midnight UTC. In US timezones (e.g. UTC-5), this becomes `2026-12-03 19:00:00`, shifting the calendar date backwards by one full day. Calling `toISOString()` shifts it again.
* **Our Solution** (`src/utils/dateUtils.js`):
  - Dates are treated as **pure `"YYYY-MM-DD"` calendar strings** throughout the entire app.
  - Date math uses **Noon-UTC anchoring** (`Date.UTC(y, m, d, 12)`). Adding days at 12:00 UTC means daylight saving time (DST) shifts of $\pm 1$ hour can never cross midnight.
  - "Today" is defined via `localDateStr()`, which inspects the user's actual device year, month, and day, never `toISOString()`.
  - Chronological comparison reduces to standard lexicographic string comparison: `"2026-12-05" < "2026-12-06"`.

### 3. Independent Revision Lifecycles
* Completing Revision 1 **never** marks Revision 2 as completed.
* Missing Revision 1 **never** delays Revision 2.
* Each revision records its own exact `completed_at` timestamp.
* Users can **Undo** any completed revision back to pending.

### 4. Streak Calculation
Implemented in `src/pages/Dashboard.jsx` (`computeStreak`):
- A user's streak is the number of **consecutive days** with at least one completed revision.
- Anchored to **today**; if today has no completions yet, it gracefully anchors to **yesterday** so a streak isn't broken mid-day before the user has studied.

---

## Project Structure

```
RivisionPlan/
├── public/                     # Static assets
├── supabase/
│   └── schema.sql              # The complete DB migration (tables, indexes, RLS, grants)
├── src/
│   ├── components/             # Reusable UI components
│   │   ├── AddTaskModal.jsx    # Modal for creating & editing learning tasks
│   │   ├── Navbar.jsx          # Header with user menu, theme toggle, mobile toggle
│   │   ├── ProtectedRoute.jsx  # Route guard redirecting unauthenticated users to /login
│   │   ├── RevisionCard.jsx    # Card showing revision status, due date, Done/Undo actions
│   │   ├── RevisionDetailModal.jsx # Full modal showing task notes & all 4 revisions history
│   │   ├── Sidebar.jsx         # Desktop sidebar + mobile slide-in drawer
│   │   ├── StatCard.jsx        # Metric summary tile with colored accent bar
│   │   ├── TaskCard.jsx        # Learning task card with category, difficulty, edit/delete
│   │   └── ui.jsx              # Reusable primitives: Button, Modal, ConfirmDialog,
│   │                           # Spinner, StatusBadge, EmptyState, ErrorBanner
│   ├── hooks/                  # Custom React hooks
│   │   ├── useAuth.jsx         # AuthContext provider + useAuth hook
│   │   ├── useRevisions.js     # Revisions state, optimistic Done/Undo, memoized groupings
│   │   ├── useTasks.js         # Tasks state, CRUD handlers, loading & error states
│   │   └── useTheme.js         # Light/dark mode toggle with localStorage & system sync
│   ├── pages/                  # Route-level views
│   │   ├── Analytics.jsx       # Recharts visualizations (14-day bar, 6-mo area, category pie)
│   │   ├── Calendar.jsx        # Month grid view with color-coded day dots & side panel
│   │   ├── Dashboard.jsx       # Overview: 7 stat cards, streak, Today/Overdue/Upcoming queues
│   │   ├── Login.jsx           # Sign-in form with validation & error handling
│   │   ├── Revisions.jsx       # Tabbed revision queues (Overdue / Today / Upcoming / Done)
│   │   ├── Settings.jsx        # Theme toggle, notification permissions, schedule guide
│   │   ├── Signup.jsx          # Sign-up form with email confirmation guidance
│   │   └── Tasks.jsx           # Searchable, filterable list of all learning tasks
│   ├── services/               # Data-access layer (talking to Supabase)
│   │   ├── authService.js      # signUp, signIn, signOut, getCurrentUser
│   │   ├── revisionService.js  # getRevisions, completeRevision, uncompleteRevision
│   │   ├── supabase.js         # Supabase client instantiation & env verification
│   │   └── taskService.js      # createTask (with compensation rollback), update, delete
│   ├── utils/                  # Pure utility modules
│   │   ├── dateUtils.js        # Timezone-safe string date math & formatting
│   │   ├── notifications.js    # Browser notification permission, throttling, test send
│   │   └── revisionScheduler.js# The core 1-2-7-21 spaced repetition generator
│   ├── App.jsx                 # Route definitions & app shell
│   ├── index.css               # Tailwind v4 import & dark variant configuration
│   └── main.jsx                # React DOM root render
├── .env                        # Local environment variables (gitignored)
├── .env.example                # Template for environment variables
├── package.json
├── vite.config.js              # Vite configuration with Tailwind CSS v4 plugin
└── README.md
```

---

## Setup & Running Locally

### Prerequisites
- **Node.js** (v18 or newer recommended)
- A free **Supabase** account ([supabase.com](https://supabase.com))

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd RivisionPlan
npm install
```

### 2. Configure Supabase Database
1. Go to your Supabase project dashboard → **SQL Editor**.
2. Open the file `supabase/schema.sql` in this repo, copy its entire contents, paste it into the SQL Editor, and click **Run**.
3. This creates:
   - `learning_tasks` and `task_revisions` tables
   - Performance indexes on `user_id`, `category`, `due_date`, and `status`
   - Row Level Security policies scoping access to `auth.uid()`
   - Grants for `anon`, `authenticated`, and `service_role`

*(Optional tip for local dev: Go to **Authentication → Providers → Email** in Supabase and toggle off "Confirm email" if you want instant logins without clicking verification emails).*

### 3. Environment Variables
Create a `.env` file in the project root (copied from `.env.example`):

```bash
cp .env.example .env
```

Fill in your Supabase project credentials (found in **Project Settings → API**):

```env
# Frontend variables (must be prefixed with VITE_ to be exposed to the browser)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-anon-key
```

> **Security Note**: Never prefix your Supabase `service_role` secret key with `VITE_`. Vite bakes all `VITE_*` variables directly into the client-side JavaScript bundle. Only the publishable `anon` key should ever be in `.env`.

### 4. Start the Development Server
```bash
npm run dev
```

Open your browser to `http://localhost:5173/`.

### 5. Build for Production
```bash
npm run build
npm run preview
```

---

## Feature Walkthrough

### 1. Authentication (`/login`, `/signup`)
- Client-side regex email validation and minimum password length enforcement.
- Graceful handling of Supabase's email-confirmation flow (shows an informative "Check your inbox" screen if email confirmation is enabled).
- Auth state is automatically persisted in `localStorage` across page reloads via Supabase's session subscriber.
- Unauthenticated users are redirected to `/login`; authenticated users trying to visit `/login` are redirected to `/dashboard`.

### 2. Dashboard (`/dashboard`)
- **Headline Stat Cards**: Total tasks, Revisions Due Today, Overdue, Completed, Upcoming, Daily Completion %, and Current Study Streak.
- **Dynamic Streak Counter**: Tracks unbroken consecutive days of completed revisions.
- **Priority Queues**:
  1. **Due Today**: Your primary daily agenda.
  2. **Overdue**: Urgent missed reviews, highlighted in high-contrast red.
  3. **Upcoming**: Next 7 days preview so you can plan ahead.
- Triggers a daily browser notification check on initial load.

### 3. Tasks Management (`/tasks`)
- Filter tasks by **Category** (preset: DSA, Development, College, Projects, Interview Prep, Personal Learning, or custom user categories).
- Filter by **Difficulty** (Easy, Medium, Hard).
- Live search bar matching title and notes.
- **Add / Edit Modal**: Pick or type a category, select difficulty, enter notes, and choose the learning date.
- **Safe Delete**: Confirmation dialog warning that deleting a task will cascade-delete all 4 of its scheduled revisions.

### 4. Revisions Queue (`/revisions`)
- Dedicated tabs: **Overdue** (red badge when $> 0$), **Due Today**, **Upcoming**, and **Completed**.
- Every revision card features:
  - Task title and category.
  - "Revision X of 4" chip.
  - Due date with relative badge (e.g. "Overdue by 3 days", "Due today").
  - One-click **Done** (marks completed and records timestamp) and **Undo** (reverts to pending).
  - Notes excerpt and full-detail modal trigger.

### 5. Calendar View (`/calendar`)
- Full month grid view with responsive day cells.
- Visual colored dots indicating activity on each day:
  - 🟣 **Indigo dot**: Tasks originally learned on this day.
  - 🟢 **Green dot**: Revisions completed.
  - 🔵 **Blue dot**: Revisions scheduled / pending.
  - 🔴 **Red dot**: Revisions that are currently overdue.
- Clicking any day opens a side inspector listing all events for that date.

### 6. Analytics & Progress (`/analytics`)
Built with **Recharts**, fully theme-aware:
- **Weekly Learning Activity**: Bar chart showing revisions completed per day over the last 14 days.
- **Monthly Progress**: Dual-area chart comparing revisions due vs revisions completed over the last 6 months.
- **Category Distribution**: Donut/Pie chart illustrating which topics you spend the most time studying.
- **KPI Summary Row**: Total tasks, completion rate %, pending vs overdue counts.

### 7. Browser Notifications (`/settings`)
- Native Web Notifications API integration (`src/utils/notifications.js`).
- Once-per-day throttle using `localStorage` key `revision-manager-last-notified` so users are never spammed.
- User permission manager with live status indicators (`Allowed`, `Blocked in browser`, `Not asked yet`).
- "Send test notification" button to verify OS/browser permissions.

### 8. Theme System (Light / Dark)
- Controlled via `src/hooks/useTheme.js`.
- Defaults to the user's OS preference (`prefers-color-scheme: dark`).
- Persists user override in `localStorage`.
- Toggles the `.dark` class on `document.documentElement`, matching Tailwind v4's `@custom-variant dark`.

---

## Troubleshooting & FAQ

#### Q: When running the schema, I see `ERROR: 42710: policy "..." already exists`.
**A**: This means the tables and RLS policies were already created on a prior run. Run only the `GRANT` block:
```sql
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON public.learning_tasks TO anon, authenticated, service_role;
GRANT ALL ON public.task_revisions TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
```

#### Q: When logging in, I see `permission denied for table learning_tasks`.
**A**: PostgreSQL created the tables under the postgres administrative role, but didn't grant access to PostgREST's `authenticated` and `anon` roles. Run the `GRANT` block above in your Supabase SQL Editor.

#### Q: Why aren't my browser notifications showing up?
**A**:
1. Check `/settings` to see if permissions are `Allowed`. If it says `Blocked in browser`, click the lock/settings icon next to the URL in your browser's address bar and set Notifications to "Allow".
2. Operating systems (macOS, Windows, Linux) have system-level "Do Not Disturb" or "Focus Assist" modes that suppress browser notifications.
3. Test by clicking the **Send test** button in `/settings`.

#### Q: If I edit a task's `learned_at` date, why don't existing revisions move?
**A**: This is a deliberate design decision. Changing a past learning date shouldn't silently rewrite your historical revision schedule. If you want to restart a schedule for a topic, create a new task for that study session.

---

## Changelog (Recent Updates)

### 2026-12-07
- **Fixed duplicate Overdue display**: Removed redundant "Overdue Tasks" (task-centric) section from Dashboard, keeping only the revision-centric "Overdue" section that displays individual overdue revisions
- **Revised RevisionCard display states**: Now clearly distinguishes between:
  - *Completed*: Green styling, strikethrough text, Completed badge, Undo button
  - *Pending (Today/Overdue)*: Checkbox with color-coded background (blue today, red overdue)
  - *Scheduled (Future)*: Read-only "Scheduled" chip, not yet actionable
- **Exported common icons** from `ui.jsx` (`AlertCircle`, `Inbox`) to avoid duplicate imports
- **Removed unused code**: Cleaned up `LearnTodayRow` warning props, `overdueTasks` memo, `studyBusy` state, and `handleCompleteOverdue` function from Dashboard

---

## License

This project was built as an open, extensible spaced-repetition framework. Feel free to use, modify, and expand it for your own learning workflows!

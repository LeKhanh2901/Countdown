<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# MyCountdown · Project Guidelines & Rules

## 1. Tech Stack
- **Framework:** Next.js 16.3.1 (App Router)
- **Runtime:** Node.js 24 LTS / Node.js 20+
- **Language:** TypeScript 5 (Strict mode)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`)
- **State Management & Caching:** TanStack React Query v5 (`@tanstack/react-query`) with Optimistic Updates
- **Database & BaaS:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Push Notification & PWA:** Web Push API (`web-push`, Service Worker `public/sw.js`, `manifest.json`)
- **Interactive Audio & FX:** Native Web Audio API Synthesizer (`soundEffects.ts`), `canvas-confetti`
- **Icons:** `lucide-react`
- **Package Manager:** npm / yarn

---

## 2. Directory Structure & Architecture
```text
src/
├── app/                  # Next.js App Router
│   ├── api/
│   │   ├── cron/reminders/  # Vercel Cron handler for daily reminder push
│   │   └── push/            # Web push endpoints (subscribe, send, test)
│   ├── globals.css          # Tailwind CSS v4 & custom scrollbar setup
│   ├── layout.tsx           # Root layout (SEO, Plus Jakarta Sans font, PWA, SW script)
│   └── page.tsx             # Entry page rendering MyCountdownApp
├── components/           # UI Components
│   ├── CountdownCard.tsx    # Countdown timer with isolated 60s ticking interval
│   ├── CalendarSection.tsx  # Month & Year calendar with activity completion dots
│   ├── ChecklistSection.tsx # Daily tasks & Master goals with category filters & confetti
│   ├── GoalsView.tsx        # Goal selection screen
│   ├── GoalModal.tsx        # Event & deadline editor with random quote generator
│   ├── StatsView.tsx        # Streak, daily completion rate & category breakdown
│   ├── SettingsModal.tsx    # Theme toggle, sound FX, Web Push registration & test
│   ├── NotificationsPanel.tsx # In-app notification slide-over drawer
│   ├── BottomNav.tsx        # Fixed mobile bottom navigation with quick add button
│   ├── QuickAddModal.tsx    # Quick task/goal creation modal
│   └── QueryProvider.tsx    # TanStack Query client provider (staleTime: Infinity)
├── hooks/
│   └── useSupabaseData.ts   # Central data hook: Queries, optimistic mutations, cache sync
├── utils/
│   ├── dateUtils.ts         # Countdown calculation, date formatting & calendar matrix
│   ├── soundEffects.ts      # Web Audio API sound synthesizer (check, uncheck, celebration)
│   ├── pushNotification.ts  # Service worker & Web Push subscription manager
│   └── supabase/client.ts   # Supabase browser client
├── types/
│   └── index.ts             # TypeScript interfaces (Goal, TaskItem, AppNotification...)
└── data/
    └── initialData.ts       # Default fallback goals and inspirational quotes
```

---

## 3. Code Conventions & Best Practices
- **App Router:** Use App Router conventions under `src/app/`. Keep pages server-friendly and mark client interaction roots with `'use client'`.
- **Path Aliases:** Always use `@/` alias (maps to `src/`).
- **Data Mutations:** All Supabase data modifications (create, toggle, delete) **must** go through TanStack Query mutations in `useSupabaseData.ts` with **Optimistic Updates** (`onMutate`) for zero-latency UI response.
- **Performance & Re-rendering:**
  - Wrap leaf interactive components with `React.memo`.
  - Use `useMemo` and `useCallback` for derived lists, handlers, and date calculations.
  - Do not use 1-second intervals for countdown if seconds are not displayed (use 60s interval in `CountdownCard.tsx`).
  - Lazy load non-critical modals and secondary tab views via `React.lazy` and `React.Suspense`.
- **Sound Effects:** Do not load heavy external `.mp3` files. Use the synthesizer functions in `soundManager` (`src/utils/soundEffects.ts`).
- **Styling:** Use Tailwind CSS v4 classes. Follow clean, modern glassmorphism and subtle border/shadow styling with full dark mode support (`dark:` modifier).
- **TypeScript:** Strict typing at all times. Never use `any` when an interface can be defined in `src/types/index.ts`.

---

## 4. Environment Variables
All secrets are managed in `.env` (whitelisted `.env.example` in `.gitignore`):
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase anon/publishable key
- `SUPABASE_SECRET_KEY`: Supabase service role secret key
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: VAPID public key for Web Push
- `VAPID_PRIVATE_KEY`: VAPID private key for Web Push
- `CRON_SECRET`: Secret token for Vercel Cron authentication

---

## 5. Key Commands
- `npm run dev` / `yarn dev` — Start development server with Turbopack
- `npm run build` / `yarn build` — Production build
- `npm run type-check` / `yarn type-check` — TypeScript type checking
- `npm run lint` / `yarn lint` — ESLint check

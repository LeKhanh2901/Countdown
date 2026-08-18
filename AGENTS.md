<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project Guidelines

## Tech Stack
- **Framework:** Next.js 16.3.1 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4
- **Runtime:** Node.js 24 LTS
- **Package Manager:** npm

## Code Conventions
- Use **App Router** (`src/app/`) for all pages
- Use **React Server Components** by default; only add `'use client'` when needed
- Use **Next.js Font** (`next/font`) for typography
- Import paths use `@/` alias (maps to `src/`)
- Use **ESLint** for code quality (`npm run lint`)

## Performance Rules
- Minimize `'use client'` directives — keep logic on the server
- Use `next/image` for all images
- Use `next/link` for client-side navigation
- Leverage React Server Components for data fetching
- Use `loading.tsx` and `error.tsx` for streaming and error boundaries

## Key Commands
- `npm run dev` — Start dev server (Turbopack)
- `npm run build` — Production build
- `npm run type-check` — TypeScript check
- `npm run lint` — ESLint check

# Next.js App

A modern Next.js application bootstrapped with the latest best practices.

## Tech Stack

- **Framework:** Next.js 16.3 (App Router)
- **Runtime:** Node.js 24 LTS
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Bundler:** Turbopack (default)
- **Linting:** ESLint 9

## Prerequisites

- Node.js >= 20 (see `.nvmrc` for exact version)
- npm >= 10

## Getting Started

```bash
# Use the correct Node.js version
nvm use

# Install dependencies
npm install

# Start development server (with Turbopack)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with Turbopack |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run type-check` | Run TypeScript type checking |

## Project Structure

```
src/
  app/          # App Router pages and layouts
    layout.tsx  # Root layout
    page.tsx    # Home page
    globals.css # Global styles
public/         # Static assets
```

## Performance Features

- **Turbopack** for fast development bundling
- **App Router** with React Server Components
- **Automatic image optimization** via `next/image`
- **Font optimization** via `next/font` (Geist font)
- **Streaming SSR** with Node.js native streams
- **Partial Prerendering** support
- **Automatic code splitting**

## Deployment

The application can be deployed to:

- [Vercel](https://vercel.com) (recommended, one-click deploy)
- Docker with `output: 'standalone'`
- Any Node.js hosting platform

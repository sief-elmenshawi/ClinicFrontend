# Clinic Appointment System — Frontend

> Modern, bilingual (Arabic RTL / English LTR) web frontend for **Clinic Appointment System** — a clinic, doctor scheduling, and patient booking platform built with React 19, TypeScript, Vite 8, Tailwind CSS 4, Zustand 5, TanStack React Query 5, and React Router 7.

## Tech Stack

- **React 19 + TypeScript 6 (`strict: true`)** — type-safe component architecture
- **Vite 8** — fast dev server with `/api` proxy and vendor `manualChunks` splitting
- **Tailwind CSS 4** — utility-first styling via `@tailwindcss/vite` with semantic light/dark design tokens
- **Zustand 5** — persisted auth (`clinic.auth`) and language (`clinic.lang`) stores
- **TanStack React Query v5** — server-state caching, optimistic updates, and cache isolation on logout
- **React Hook Form 7 + Zod 4** — localized schema-driven forms via `@hookform/resolvers`
- **Axios** — HTTP client with single-flight JWT refresh on `401` and session-expiry notifications
- **React Router v7** — lazy-loaded routes, role guards (`Admin` / `Doctor` / `Patient`), and post-login redirect recovery
- **date-fns** — safe, locale-aware (`ar` / `en-US`) date & time formatting
- **Lucide React** — consistent iconography with RTL/LTR mirroring
- **OxLint** — fast Rust-powered linter
- **Vitest + React Testing Library + Playwright** — unit, component, and Chromium E2E test suites

## Features

- **Bilingual Arabic & English (`RTL` / `LTR`):**
  - Arabic (`ar`, RTL) is the default language, with an instant `EN / عربي` switcher persisted to `localStorage` (`clinic.lang`) and applied pre-paint in `index.html`.
  - Dedicated typography (`Cairo` for Arabic, `Plus Jakarta Sans` for English), automatic arrow/drawer mirroring, and localized dates, status labels, validation messages, and dynamic `document.title` per route.
- **Authentication & Session Lifecycle:**
  - Patient registration and multi-role login (`Admin`, `Doctor`, `Patient`) with JWT access + rotating refresh tokens.
  - Concurrent `401` refresh deduplication, automatic replay of failed requests, session-expired toast notifications, and full React Query cache clearing on logout.
  - Preserves `state.from` across login so guests clicking a booking slot return directly to the doctor profile.
- **Role-Specific Portals:**
  - **Public:** Specialization browser, doctor directory with sorting/search, and doctor profiles with time-of-day grouped slots (`Morning` / `Afternoon` / `Evening`) and patient ratings.
  - **Patient (`/patient`):** Upcoming/completed/cancelled appointment filters, rescheduling, cancellation, and doctor rating modal.
  - **Doctor (`/doctor`):** Daily schedule with `DateStrip`, pagination, optimistic confirmation, visit completion notes, no-show confirmation modal, and real-time notification bell (`mark all as read`).
  - **Admin (`/admin`):** Live KPIs dashboard (`GET /api/AdminDashboard`), waiting list, doctor daily status breakdown, paginated doctor & specialization management with cross-page search, working hours validation, and time-off scheduling.
- **Resilience & Accessibility:**
  - Light/dark theme toggle (`clinic.theme`) applied before first paint.
  - Accessible focus-trapped modals, skip-to-content links, offline connectivity banner, React `ErrorBoundary`, midnight date roll-over hook (`useToday` / `useSyncedDate`), and a dedicated `404` page.

## Getting Started

```bash
npm install
npm run dev
```

The dev server runs on `http://localhost:5173`. API requests target same-origin `/api` and are proxied by Vite to `http://localhost:5136` (configurable via `VITE_API_BASE_URL`).

### Environment

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | unset | Optional backend origin (e.g. `https://api.example.com`). When unset, requests use same-origin `/api`. In dev, Vite proxies `/api` to `http://localhost:5136`. |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `5173` |
| `npm run build` | Type-check (`tsc -b`) and create production bundle in `dist/` |
| `npm run preview` | Serve the production build locally on port `4173` |
| `npm run lint` | Run OxLint across the codebase |
| `npm test` | Run Vitest unit & component tests |
| `npm run test:e2e` | Run Playwright E2E tests against `vite preview` |

### Running E2E Tests Locally

If Playwright Chromium is not installed yet:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

CI runs `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e` automatically via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Project Structure

```text
.github/workflows/
  ci.yml                  # Lint, Vitest, build, and Playwright E2E CI pipeline
e2e/
  clinic-flows.spec.ts    # End-to-end Playwright browser tests
src/
  __tests__/              # Vitest unit & component test suites
  api/                    # Axios client, 401 refresh interceptor, and typed API modules
  components/
    layout/               # PublicLayout, ProtectedLayout, AuthShell, ScrollToTop
    ui/                   # Reusable UI primitives, modals, pagination, toggles, states
  hooks/                  # useCurrentPatient, useCurrentDoctor, useLanguage, useTheme, usePageTitle, useToday
  lib/                    # queryClient, navigation guards helper, safe date/status formatting, cn()
  pages/                  # Public, auth, 404, patient, doctor, and admin route views
  routes/                 # RequireRole and RedirectIfAuthed route guards
  stores/                 # Zustand stores (auth.ts, language.ts)
  test/                   # Vitest setup
  types/                  # Shared TypeScript interfaces matching backend DTOs
```

## Related

- Backend: [sief-elmenshawi/ClinicAppointmentSystem](https://github.com/sief-elmenshawi/ClinicAppointmentSystem)

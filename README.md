# CUI Lab Equipment: Campus Resource Booking frontend

CSC337 Advanced Web Technologies, Lab Final. **Muneeb Ur Rehman Zia, FA23-BCS-110.**
Variant 0: resource = lab equipment, booking = loan, 409 rule = "Not enough units left".

| | |
| --- | --- |
| Live site | https://campus-resource-booking-rho.vercel.app |
| Health check | https://campus-resource-booking-rho.vercel.app/api/health |
| Live booking API | https://cui-booking-api.vercel.app/health |
| Test users | `student1` / `pass1234` and `staff1` / `pass1234` |

- **Web app** (this folder): Next.js 15 App Router, TypeScript, Tailwind CSS 4, TanStack Query 5, NextAuth 5, pino.
- **[booking-api/](booking-api)**: my midterm Express and PostgreSQL API, adapted to the contract in the exam paper.

## Run it

Needs Node.js 20 or newer. No Docker needed. Create the two env files first:

```powershell
copy .env.example .env.local
copy booking-api\.env.example booking-api\.env
```

Fill in `AUTH_SECRET` and `JWT_SECRET` with any long random text. Then use three terminals:

```powershell
# 1: database, keep it running
cd booking-api
npm install
npm run db:local

# 2: API on port 4000
cd booking-api
npm run db:setup
npm start

# 3: web app on port 3001
npm install
npm run build
npm start
```

## Tests

| Command | What it checks |
| --- | --- |
| `npm test` | Jest and React Testing Library: booking form validation, optimistic update and rollback, card availability, health check 200 and 503, staff role check 401, 403 and 200 |
| `npx playwright install chromium`, then `npm run test:e2e` | Playwright: log in as student1, book and see it in the list; the 409 message; `/staff` access |
| `npm --prefix booking-api test` | The API contract, including 8 parallel requests for the last unit (needs the API running) |

To run the Playwright tests against the live site, set the two addresses first:

```powershell
$env:E2E_BASE_URL = "https://campus-resource-booking-rho.vercel.app"
$env:E2E_API_URL = "https://cui-booking-api.vercel.app"
npm run test:e2e
```

## Where each requirement is

| Question | Where |
| --- | --- |
| Q1 rendering strategies | [DECISIONS.md](DECISIONS.md), `src/app/` |
| Q1 custom 404 | `src/app/resources/[id]/not-found.tsx` |
| Q2a dashboard query, optimistic mutation and rollback | `src/features/bookings/hooks.ts` |
| Q2a 409 message next to the form | `src/features/bookings/BookingForm.tsx` |
| Q2b NextAuth Credentials, role in the session | `src/auth.ts` |
| Q2b route protection | `src/middleware.ts` |
| Q2b role checked again on the server | `src/lib/session.ts`, used by `src/app/staff/page.tsx` and the booking Route Handlers |
| Q3 tests | `src/**/*.test.ts(x)`, `e2e/`, [evidence/tests.png](evidence/tests.png) |
| Q4 health check | `src/app/api/health/route.ts` |
| Q4 correlation id | `src/middleware.ts`, `src/lib/logger.ts`, `src/lib/with-log.ts`, [evidence/logs.txt](evidence/logs.txt) |
| Q4 footer on every page | `src/components/Footer.tsx` |
| Live screenshots | [evidence/screenshots/](evidence/screenshots) |

## One request through the system

```
browser ──► middleware ──► Route Handler ──► booking API ──► PostgreSQL
            checks or      checks the role,  receives the
            creates the    logs status and   same id and
            id, logs       duration          logs it too
```

The id is accepted from the caller only if it matches `[A-Za-z0-9._-]{1,64}`. Otherwise a new one is made, so nobody can
write fake lines into the logs. ISR pages are rebuilt in the background, outside any request, so those lines have no id.

## Deployment

Two Vercel projects: the web app from this folder, and the API from `booking-api/` as one serverless function. The API
uses a Neon PostgreSQL database.

## Environment variables

All are server-only. On Vercel they are set in Project Settings and are not in this repository.

| Project | Variable | Meaning |
| --- | --- | --- |
| Web | `API_URL` | Base URL of the booking API |
| Web | `AUTH_SECRET` | Encrypts the session cookie |
| API | `DATABASE_URL` | PostgreSQL connection string |
| API | `JWT_SECRET` | Signs access tokens |

## What changed from the midterm API

| Midterm | Now |
| --- | --- |
| `email` login, returns `token` | `username` login, returns `accessToken` |
| `/equipment` and `/loans` | `/resources` and `/bookings` |
| Catalogue needed a login, no pages | Public, with `page`, `limit` and `q` |
| 400 for invalid input | 422, with the field names |
| Socket.IO and Redis | Removed: the exam does not use them, and serverless hosting cannot keep sockets open |

The row lock behind the 409 rule is the same as in the midterm. `GET /bookings` (staff only) is an extra route, because
staff need a list before they can change a status.

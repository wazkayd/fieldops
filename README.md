# FieldOps

A field-service operations platform: a phone app for technicians, a web console for dispatchers and one shared API.
It is a portfolio project. People, jobs, places and figures are fictional.

**Status:** foundation only. The three parts start, share one visual style and report whether the server and database are running. Sign-in, jobs, offline work and photo evidence are not built yet.

## Stack

| Area | Choice |
|---|---|
| Phone app | Expo 58, React Native, TypeScript |
| Web console | Next.js 16, React 19, TypeScript, CSS Modules |
| API | Python 3.13, FastAPI, SQLAlchemy 2, Alembic |
| Data | PostgreSQL 17 |
| Tests | pytest, Vitest, Jest, React Testing Library |
| Tooling | npm workspaces, uv, Docker Compose, GitHub Actions |

## Layout

```text
apps/
  api/            REST API (one modular service)
  mobile/         Technician phone app
  web/            Dispatcher console
packages/
  design-tokens/  Colours, spacing and text sizes shared by both apps
```

## Run it locally

Requirements: Node.js 22.13 or newer, Docker Desktop and [uv](https://docs.astral.sh/uv/), which also fetches Python 3.13 if it is missing.

```bash
npm install
npm run setup:api                        # install the API's Python packages
cp apps/api/.env.example apps/api/.env
npm run db:up                            # PostgreSQL in Docker, on port 5434
npm run db:deploy                        # apply database migrations
npm run dev                              # API on :8000, web console on :3010
```

The web console is at `http://localhost:3010` and the API's own documentation at `http://localhost:8000/docs`.

### On a phone

The phone and the computer must be on the same Wi-Fi network.

1. Install **Expo Go** from the App Store or Google Play. An iPhone needs iOS 16.4 or newer.
2. On an iPhone, create a free account at [expo.dev](https://expo.dev/signup). Sign in to it in Expo Go, and on the computer with `npx expo login`.
3. Run `npm run dev:api:phone` in one terminal. It lets other devices on the network reach the development API, so use it only on a network you trust. Windows may ask whether to allow this; choose private networks.
4. Run `npm run dev:mobile` in a second terminal, and scan the QR code: with the Camera app on iPhone, or inside Expo Go on Android.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the API and web console |
| `npm run lint` | Style and mistake checks in every part |
| `npm run typecheck` | Type checks in every part |
| `npm run test` | All tests. The API tests need the local database running |
| `npm run build` | Production web build and phone app bundles |
| `npm run db:down` | Stop the local database |

API tests create and use a separate `fieldops_test` database, so they never touch development data.

Check the API:

- `GET /health/live` reports that the process is up.
- `GET /health/ready` reports whether the database is reachable (200 or 503).

## Decisions

| Decision | Choice |
|---|---|
| Organisations | One demo organisation |
| Web console and API | The browser only talks to the web console, which forwards `/api/*` to the API. Sign-in cookies stay first-party. |
| Colours | Defined once in `packages/design-tokens`. A test checks that each text and background pair meets WCAG AA contrast. |
| Expo version | 58, the version in the App Store's Expo Go, so the app can be tried on an iPhone without a paid Apple account |
| Map | Illustrative only. No live tracking. |
| Payments | None |

## Secrets

Nothing secret belongs in this repository. Real values live in `.env` files, which Git ignores, or in the hosting dashboards. The database credentials in `docker-compose.yml` and the example files only open the local development database.

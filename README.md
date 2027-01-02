# FieldOps

A field-service operations platform: a phone app for technicians, a web console for dispatchers and one shared API.
It is a portfolio project. People, jobs, places and figures are fictional.

**Status:** sign-in and roles. People sign in to the web console or the phone app, administrators manage the team, and every account change is recorded. Jobs, offline work and photo evidence are not built yet.

## Specifications

- [Project specification](docs/FIELDOPS_PROJECT_SPEC.md): what FieldOps does, job statuses, permissions, offline rules and stages
- [Design specification](docs/FIELDOPS_DESIGN_SPEC.md): what people see and how they interact with it
- [Image assets](docs/FIELDOPS_IMAGE_ASSETS.md): where pictures come from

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
  api-types/      TypeScript types generated from the API, used by both apps
  design-tokens/  Colours, spacing and text sizes shared by both apps
docs/             Specifications
```

## Run it locally

Requirements: Node.js 22.13 or newer, Docker Desktop and [uv](https://docs.astral.sh/uv/), which also fetches Python 3.13 if it is missing.

```bash
npm install
npm run setup:api                        # install the API's Python packages
cp apps/api/.env.example apps/api/.env
npm run db:up                            # PostgreSQL in Docker, on port 5434
npm run db:deploy                        # create the tables
npm run db:seed                          # create the demo accounts
npm run dev                              # API on :8000, web console on :3010
```

The web console is at `http://localhost:3010` and the API's own documentation at `http://localhost:8000/docs`.

After this first setup, `npm run dev` is enough. It starts the database and applies new migrations itself, but Docker Desktop must be open. Website changes appear at once; after changing the API, stop it with Ctrl+C and run it again. (Automatic API restarts are off because on Windows they also stop the website.)

Seeding creates an administrator (`admin@fieldops.test`), a dispatcher (`dispatcher@fieldops.test`) and four technicians (for example `tunde@fieldops.test`). Their passwords are the `SEED_` values in `apps/api/.env`. The example passwords are public, so seeding refuses them when `ENVIRONMENT=production`. Running it again leaves existing accounts alone.

### On a phone

The phone and the computer must be on the same Wi-Fi network.

1. Install **Expo Go** from the App Store or Google Play. An iPhone needs iOS 16.4 or newer.
2. On an iPhone, create a free account at [expo.dev](https://expo.dev/signup). Sign in to it in Expo Go, and on the computer with `npx expo login`.
3. Run `npm run dev:api:phone` in one terminal. It lets other devices on the network reach the development API, so use it only on a network you trust. Windows may ask whether to allow this; choose private networks.
4. Run `npm run dev:mobile` in a second terminal, and scan the QR code: with the Camera app on iPhone, or inside Expo Go on Android.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the database, API and web console |
| `npm run lint` | Style and mistake checks in every part |
| `npm run typecheck` | Type checks in every part |
| `npm run test` | All tests. The API tests need the local database running |
| `npm run build` | Production web build and phone app bundles |
| `npm run api:types` | Regenerate the apps' types after changing the API. A test fails if this is forgotten |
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

## Sign-in and roles

| Concern | Approach |
|---|---|
| Roles | Technician, dispatcher and administrator. The API reads the role from the database on every request, so a change applies at once. |
| Who can do what | Administrators manage accounts and read the change history. Everyone can change their own password in the web console. Hiding a menu link is only a courtesy: the API makes the decision. |
| Passwords | Stored as Argon2id hashes, at least 12 characters. A wrong password, an unknown email and an inactive account all get the same answer. |
| Guessing | Five failed attempts per account from one address, 30 from one address, or 50 per account from anywhere, then a wait of up to 15 minutes. Counted in memory, which suits one API process. |
| Web sessions | A random token in a cookie that page scripts cannot read, for 7 days. Changes sent from any other website are refused. |
| Phone sessions | A random token in the phone's encrypted storage, for 30 days. Without signal the person stays signed in, and the app checks with the server when it is next opened with signal. |
| Ending sessions | The server keeps only a hash of each token and deletes it at sign-out. Deactivating someone or resetting their password signs them out everywhere. |
| Administrators | They cannot demote or deactivate themselves, so there is always at least one. |
| Change history | Saved together with the change it describes, and never includes passwords. |

Behind a hosting provider, set `TRUSTED_PROXIES` to the number of proxies in front of the API, so that attempts are counted per visitor.

## Secrets

Nothing secret belongs in this repository. Real values live in `.env` files, which Git ignores, or in the hosting dashboards. The database credentials in `docker-compose.yml` and the example files only open the local development database.

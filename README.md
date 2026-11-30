> **Created in 2019.** In 2026 the project was updated with the help of AI: dependencies and tooling were upgraded, the code was refactored, bugs were fixed and tests were added.

# Steam Inventory Manager

[![CI](https://github.com/dsyncerek/steam-inventory-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/dsyncerek/steam-inventory-manager/actions/workflows/ci.yml)

A web application for managing Steam bots (trading or storage accounts) and tracking the value of their inventories in one place.

**Live demo:** [steam-inventory-manager.dsyncerek.dev](https://steam-inventory-manager.dsyncerek.dev) – click **Try the demo** to explore it without a Steam account (demo data is reset every hour). API docs: [/api/docs](https://steam-inventory-manager.dsyncerek.dev/api/docs).

| Dashboard (dark)                              | Home (light)                       | Mobile                                                 |
| --------------------------------------------- | ---------------------------------- | ------------------------------------------------------ |
| ![Bot details](docs/screenshots/bot-dark.png) | ![Home](docs/screenshots/home.png) | ![Mobile dashboard](docs/screenshots/mobile-light.png) |

## Features

- **Sign in through Steam** (OpenID 2.0) – no passwords stored by the app.
- **Bots** – keep SteamID64, display name, Steam username, trade URL, 2FA and online status of each bot.
- **Inventories** – import any public Steam inventory by AppID and ContextID (CS2, Dota 2, TF2, Rust, Steam items, …) and refresh it on demand. Large inventories are fetched page by page.
- **Prices** – CS2 items are priced in EUR from the [market.csgo.com](https://market.csgo.com) price list, refreshed every 6 hours. Items without a known price show “—”.
- **Summary** – number of bots, inventories, items and the total value of everything.
- **Roles** – `USER` manages only their own bots, `ITEMS_MANAGER` can edit item prices, `ADMIN` can manage everything, including users.
- **Demo mode** – a seeded demo account behind a “Try the demo” button.
- Responsive layout and automatic light/dark theme (with a manual toggle).

## Architecture

```mermaid
flowchart LR
    Browser["Angular 22 SPA<br/>(signals, Material 3)"] -- "/api (JWT)" --> API
    subgraph Railway
        API["NestJS 12 API<br/>+ static client"] -- TypeORM --> DB[(PostgreSQL)]
    end
    API -- "OpenID 2.0" --> SteamOpenID["Steam OpenID"]
    API -- "inventory API" --> SteamCommunity["steamcommunity.com"]
    API -- "price list (every 6 h)" --> Market["market.csgo.com"]
```

The NestJS server serves both the REST API (under `/api`) and the compiled Angular app, so the whole application is deployed as a single service with one database.

## Tech stack

| Area     | Technologies                                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Angular 22 (standalone components, signals, zoneless), Angular Material 3, `@angular/build` (esbuild + Vite), RxJS               |
| Backend  | NestJS 12 (Express 5), TypeORM 1.x, PostgreSQL, `@nestjs/jwt`, `@nestjs/schedule`, `@nestjs/swagger`, class-validator, Zod (env) |
| Testing  | Vitest (+ SWC on the server), Supertest, Angular `HttpTestingController`, V8 coverage                                            |
| Tooling  | Node.js 26 LTS, TypeScript 6.0, npm workspaces, ESLint (flat config, type-aware), Prettier, husky + lint-staged, GitHub Actions  |
| Hosting  | Railway (app + managed PostgreSQL), Docker Compose for the local database                                                        |

## Getting started

Requirements: Node.js 26 (see `.nvmrc`), npm 11 and Docker.

```bash
git clone https://github.com/dsyncerek/steam-inventory-manager.git
cd steam-inventory-manager
nvm use
npm install
cp server/.env.example server/.env   # then set JWT_SECRET, e.g. openssl rand -base64 48
npm run db:up                        # PostgreSQL on localhost:5434
npm run dev                          # API on :3000, Angular dev server on :4200
```

Open <http://localhost:4200>. The dev server proxies `/api` to the API. Migrations run automatically when the API starts, and with `DEMO_MODE=true` the demo data is seeded too.

To run the production build locally: `npm run build && npm start`, then open <http://localhost:3000> (set `APP_URL=http://localhost:3000`).

## Environment variables

Defined in `server/.env` and validated on startup (`server/src/config/env.ts`). The app refuses to start with a readable error when something is missing or invalid.

| Variable         | Required | Default       | Description                                                                                     |
| ---------------- | -------- | ------------- | ----------------------------------------------------------------------------------------------- |
| `APP_URL`        | yes      | –             | Public URL of the app. Used as the Steam OpenID realm/return URL and for redirects after login. |
| `DATABASE_URL`   | yes      | –             | PostgreSQL connection string. Add `?sslmode=require` for databases that need TLS.               |
| `JWT_SECRET`     | yes      | –             | Secret for signing tokens, at least 32 characters.                                              |
| `JWT_EXPIRES_IN` | no       | `604800`      | Token lifetime in seconds (7 days).                                                             |
| `PORT`           | no       | `3000`        | HTTP port.                                                                                      |
| `DEMO_MODE`      | no       | `false`       | `true`/`1` enables the demo login and the hourly demo data reset.                               |
| `NODE_ENV`       | no       | `development` | `development`, `production` or `test`.                                                          |

## Scripts

Run from the repository root:

| Script                                          | Description                                                 |
| ----------------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                                   | API (watch mode) and Angular dev server                     |
| `npm run build`                                 | Production build of the client and the server               |
| `npm start`                                     | Start the built server (serves the API and the client)      |
| `npm test` / `npm run test:cov`                 | Unit and HTTP tests of both apps (with coverage)            |
| `npm run lint` / `npm run typecheck`            | ESLint / TypeScript checks (templates included)             |
| `npm run format` / `npm run format:check`       | Prettier                                                    |
| `npm run db:up` / `npm run db:down`             | Start/stop the local PostgreSQL container                   |
| `npm run migration:generate -w server --name=X` | Generate a migration from entity changes                    |
| `npm run migration:run -w server`               | Run pending migrations (also done automatically on startup) |
| `npm run migration:revert -w server`            | Revert the last migration                                   |

## Project structure

```
.
├── client/                      Angular app
│   ├── public/                  static assets (favicon, game icons)
│   └── src/
│       ├── app/
│       │   ├── core/            auth (service, guard, interceptor, callback), models, theme, notifications
│       │   ├── features/
│       │   │   ├── bots/        dashboard, bot list/detail, bot card, bot form, BotsStore (signals)
│       │   │   ├── inventory/   inventory tabs, inventory panel, add-inventory dialog
│       │   │   ├── items/       item card
│       │   │   ├── home/  not-found/
│       │   └── shared/          confirm dialog, validators, Steam URL helpers
│       └── test/                test setup, harness and fixtures
├── server/                      NestJS API
│   └── src/
│       ├── common/              exception filter, SteamID pipe, helpers
│       ├── config/              env validation, TypeORM options, CLI data source
│       ├── health/              /api/health
│       ├── migrations/
│       ├── modules/
│       │   ├── access-control/  roles, permissions, ownership checks
│       │   ├── auth/            Steam OpenID, JWT, global auth guard
│       │   ├── bot/  inventory/  item/  user/
│       │   ├── steam/           Steam inventory client and aggregation
│       │   └── demo/            demo account and seed data
│       └── test/                fixtures, mocks, HTTP test app
├── docker-compose.yml           local PostgreSQL
└── .github/                     CI workflow, Dependabot
```

## Data model

```mermaid
erDiagram
    USER ||--o{ BOT : owns
    BOT ||--o{ INVENTORY : has
    INVENTORY ||--o{ INVENTORY_ITEM : contains
    ITEM ||--o{ INVENTORY_ITEM : "appears in"

    USER {
        varchar steamId PK
        enum[] roles
        timestamptz createdAt
    }
    BOT {
        varchar steamId PK
        varchar name
        varchar login
        varchar tradeLink
        boolean is2FA
        boolean isOnline
        varchar ownerSteamId FK
    }
    INVENTORY {
        uuid id PK
        int appId
        int contextId
        varchar botSteamId FK
        timestamptz refreshedAt
    }
    INVENTORY_ITEM {
        uuid id PK
        uuid inventoryId FK
        varchar itemClassId FK
        int quantity
    }
    ITEM {
        varchar classId PK
        varchar name "market hash name"
        int appId
        varchar icon
        varchar color "rarity color"
        float price "EUR, nullable"
    }
```

An inventory is unique per `(bot, appId, contextId)` and an item appears once per inventory with a quantity. Deleting a user removes their bots; deleting a bot removes its inventories (`ON DELETE CASCADE`). An inventory's item count and value are computed when it is read, so they always use the current prices.

## API

Interactive documentation (OpenAPI/Swagger) is available at `/api/docs`. All endpoints except `auth` and `health` require an `Authorization: Bearer <token>` header.

| Method                 | Path                                | Permission (own / any)                      |
| ---------------------- | ----------------------------------- | ------------------------------------------- |
| `GET`                  | `/api/health`                       | public – checks the database too            |
| `GET`                  | `/api/auth/options`                 | public – which login methods are enabled    |
| `GET`                  | `/api/auth/steam`                   | public – redirects to Steam                 |
| `GET`                  | `/api/auth/steam/callback`          | public – verifies the login, redirects back |
| `POST`                 | `/api/auth/demo`                    | public, demo mode only                      |
| `GET`                  | `/api/auth/profile`                 | any signed-in user                          |
| `GET`                  | `/api/bots`                         | admin                                       |
| `GET`                  | `/api/bots/of-user/:steamId`        | own / any                                   |
| `GET` `PATCH` `DELETE` | `/api/bots/:steamId`                | own / any                                   |
| `POST`                 | `/api/bots`                         | own / any (`ownerSteamId` defaults to you)  |
| `GET`                  | `/api/inventories/of-user/:steamId` | own / any                                   |
| `GET`                  | `/api/inventories/of-bot/:steamId`  | own / any                                   |
| `GET` `DELETE`         | `/api/inventories/:id`              | own / any                                   |
| `POST`                 | `/api/inventories`                  | own / any – imports from Steam              |
| `PUT`                  | `/api/inventories/:id/refresh`      | own / any – re-imports from Steam           |
| `GET`                  | `/api/items`, `/api/items/:classId` | any signed-in user                          |
| `PATCH` `DELETE`       | `/api/items/:classId`               | items manager, admin                        |
| `GET` `PATCH` `DELETE` | `/api/users`, `/api/users/:steamId` | admin (`PATCH` changes roles)               |

## Key mechanisms

**Authentication.** `GET /api/auth/steam` redirects to Steam's OpenID 2.0 endpoint. On the callback the server checks that the assertion is for this app (`return_to`, `op_endpoint`, signed fields, a Steam `claimed_id`) and verifies it with Steam (`check_authentication`). It then creates the user if needed and redirects to `/callback#token=…`. The token is passed in the URL fragment, so it never reaches server logs. The client keeps it in `localStorage` and sends it as a bearer token. A global guard verifies the JWT and loads the user from the database on every request, so deleted users lose access immediately.

**Authorization.** Permissions are grouped into roles (`server/src/modules/access-control/roles.config.ts`). Routes declare the permissions they accept, e.g. `@Auth(BotGetAny, BotGetOwn)`. For `*:own` permissions the controller also checks that the resource belongs to the current user (`assertCanAccess`), and returns `403` otherwise. New users get the `USER` role. Other roles can be assigned by an admin via `PATCH /api/users/:steamId`. The first admin has to be set directly in the database: `UPDATE "user" SET roles = '{ADMIN}' WHERE "steamId" = '…'`.

**Inventory import.** The Steam community inventory endpoint is read in pages of 2000 items (`start_assetid`/`more_items`). Assets are grouped by class ID, and items and inventory rows are saved in a single transaction. A refresh fetches from Steam first and only then replaces the items, so a Steam failure never leaves an inventory empty.

**Prices.** On startup and every 6 hours the server downloads the market.csgo.com price list (EUR), keeps it in memory for newly imported items and updates the prices of stored CS2 items that changed. Items of other games have no price source and show “—”. Prices can also be set manually by an items manager, but CS2 prices are overwritten by the next sync.

**Demo mode.** With `DEMO_MODE=true` a demo user with three bots and sample CS2 inventories is (re)created on startup and every hour. The demo bots have made-up SteamIDs, so refreshing their inventories returns “not found” from Steam. Adding a bot with a real public SteamID works as usual.

**Frontend state.** Instead of NgRx, state lives in small injectable services built on Angular signals. `AuthService` holds the session. `BotsStore` holds bots, cached inventory details and per-item busy flags, and updates bot summaries locally after every mutation. Dialogs stay open and show the API error when a request fails.

## Error handling

- Request bodies and path parameters are validated (`ValidationPipe` with `whitelist` and `forbidNonWhitelisted`, a SteamID pipe and a UUID pipe). Invalid input returns `400` with a list of messages.
- All errors have the same JSON shape: `{ statusCode, message, error }`.
- Steam errors are translated: private inventory → `422`, unknown profile → `404`, rate limit → `503`, other failures → `502`.
- Database constraint violations are mapped to `409`/`400`. Unexpected errors return a generic `500` without internal details and are logged on the server.
- In the client, an `HttpInterceptor` signs the user out on `401`. Other errors are shown in dialogs or in a snackbar.

## Migrations

The schema is managed with TypeORM migrations in `server/src/migrations` (`synchronize` is disabled). Pending migrations run automatically when the server starts. After changing an entity:

```bash
npm run migration:generate -w server --name=AddSomething
```

CI applies all migrations to a fresh database and fails if the entities and migrations are out of sync (`migration:generate --check`).

## Testing

```bash
npm test          # both apps
npm run test:cov  # with coverage (text + HTML in */coverage)
```

- **Server** (Vitest + SWC): unit tests of services with mocked repositories, of pure logic (inventory aggregation, OpenID verification, access control, env validation, error mapping) and HTTP tests with Supertest. The HTTP tests run the real validation, auth guard, JWT and exception filter, with only the data services mocked. Line coverage is about 98%.
- **Client** (Vitest via `@angular/build:unit-test`, jsdom): components and routes rendered with real signal state, HTTP mocked with `HttpTestingController`, plus unit tests of helpers and the store. Shared fixtures and helpers live in `client/src/test/`. Line coverage is about 97%.

CI (`.github/workflows/ci.yml`) runs formatting, linting, type checking, tests with coverage, the production build and the migration check on every push and pull request.

## Deployment (Railway)

The app runs on [Railway](https://railway.com) as one service built from this repository (branch `master`) plus a managed PostgreSQL database:

- **Build command:** `npm run build`. **Start command:** `npm start` (Node version from `.nvmrc`).
- **Healthcheck:** `/api/health`. Migrations run on startup, before the server accepts traffic.
- **Variables:** `DATABASE_URL=${{Postgres.DATABASE_URL}}` (reference to the database service), `APP_URL`, `JWT_SECRET`, `PORT=3000`, `DEMO_MODE=true`.
- Do not set `NODE_ENV=production` on the service: Railway passes service variables to the build as well, and `npm ci` would then skip the dev dependencies needed to build.
- Pushing to `master` triggers a new deployment.

## License

[MIT](LICENSE)

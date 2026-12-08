# React Admin + PostgresREST-net stock portfolio demo

A runnable stock portfolio application that demonstrates a custom
[React Admin](https://marmelab.com/react-admin/) data provider backed by
[PostgresREST-net](https://github.com/unclepaul84/PostgresREST-net).

The app intentionally avoids an application-specific REST controller. React
Admin talks to generated PostgresREST-net table endpoints through one
TypeScript adapter.

## Run

Requirements: Docker with Compose v2 and a local clone of this repository.

```bash
docker compose up --build
```

Open <http://localhost:3000>. The API's OpenAPI UI is available at
<http://localhost:8080/swagger> in the default Compose setup. Stop with
`docker compose down`; add `--volumes` to reset the sample database.

Override the web port by copying `.env.example` to `.env` and changing
`WEB_PORT`.

## What is demonstrated

- generated PostgreSQL table CRUD through `/positions` and `/price_ticks`;
- React Admin list, create, edit, delete, reference, filter, and sort flows;
- translation from React Admin `page`/`perPage` to `limit`/`offset`;
- translation from React Admin sort and filter objects to query parameters;
- `X-Total-Count` handling;
- synthetic string `id` values returned by PostgresREST-net;
- sample market prices changed every two seconds by a separate ticker process;
- automatic React Admin refresh so portfolio values visibly change.

The seeded credentials and unauthenticated API are for local demonstration
only. Do not expose this Compose stack to an untrusted network.

## Architecture

```mermaid
flowchart LR
  Browser["Browser: React Admin"]
  Nginx["nginx /api reverse proxy"]
  RA["Custom data provider"]
  API["PostgresREST-net"]
  Ticker["Node price ticker"]
  DB[("PostgreSQL")]

  Browser --> RA --> Nginx --> API --> DB
  Ticker --> DB
```

The browser reaches both the static application and the API on the same origin.
Requests to `/api/*` are stripped and proxied to PostgresREST-net by nginx.

## API mapping

The relevant adapter is
[`frontend/src/dataProvider/postgresRestDataProvider.ts`](frontend/src/dataProvider/postgresRestDataProvider.ts).

| React Admin | PostgresREST-net |
| --- | --- |
| `getList` | `GET /{resource}?limit=...&offset=...&order_by=...&order_dir=...` |
| `getOne` | `GET /{resource}?id=...` |
| `getMany` | One typed `id` query per identifier |
| `getManyReference` | Same list query plus the reference filter |
| `create` | `POST /{resource}` |
| `update` / `updateMany` | `PUT /{resource}/{id}` |
| `delete` / `deleteMany` | `DELETE /{resource}/{id}` |
| List total | `X-Total-Count` response header |

PostgresREST-net uses a virtual, string `id` in responses. The adapter removes
that field from writes because it is generated from the PostgreSQL primary key.

## Local frontend development

Run PostgreSQL, the API, and the ticker, then use Vite:

```bash
docker compose up --build postgres api ticker
cd frontend
npm ci
npm run dev
```

Vite proxies `/api` to `http://localhost:8080`, matching nginx's production
behavior.

## Verify

```bash
cd frontend
npm ci
npm test
npm run build
```

Smoke-test the complete stack:

```bash
docker compose up --build -d
curl --fail http://localhost:3000
curl --fail http://localhost:8080/positions
docker compose down
```

## Schema

[`db/schema.sql`](db/schema.sql) creates and seeds `price_ticks` and
`positions`. Primary keys are required for PostgresREST-net discovery. The
`price_ticks` primary key is the ticker symbol; `positions` uses an identity
primary key.

The Compose build pins PostgresREST-net to commit
`c29e601135e96901986ff43f8819d482e7ab5efa` so the API behavior is reproducible.

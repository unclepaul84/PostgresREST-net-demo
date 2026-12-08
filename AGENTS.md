# Agent guide

## Purpose

This repository is a React Admin 5 demo backed directly by PostgresREST-net.
Keep the example small, understandable, and runnable with
`docker compose up --build`.

## Source of truth

- `compose.yml`: runtime topology and pinned PostgresREST-net build.
- `db/schema.sql`: database schema and seed data.
- `frontend/src/dataProvider/postgresRestDataProvider.ts`: all React Admin to
  PostgresREST-net protocol translation.
- `frontend/src/App.tsx` and adjacent UI files: resources and screens.
- `ticker/src/index.js`: simulated quote updates.

## Important protocol constraints

PostgresREST-net list endpoints use `limit`, `offset`, `order_by`, and
`order_dir`. The exact total is in `X-Total-Count`. Direct filters use typed
column query parameters. Operators such as `LIKE` use the JSON `filter` query
parameter.

Every discovered table needs a primary key. API responses include a synthetic
string `id` representing that key. Remove synthetic `id` from request bodies.
`PUT` and `DELETE` target `/{resource}/{id}`. Successful updates and deletes
return an `affected` count rather than the record.

Do not invent unsupported `IN`, `_sort`, `_start`, or body-based list query
parameters.

## Change workflow

1. Edit focused files in `frontend`, `ticker`, or `db`.
2. Run `cd frontend && npm test && npm run build`.
3. For runtime changes, run `docker compose config` and
   `docker compose up --build`.
4. Verify `/positions` returns JSON and `X-Total-Count`, and the browser UI
   refreshes quote values.
5. Keep credentials clearly labeled as local-demo values.

## File and style constraints

- TypeScript is strict.
- Use the existing custom data provider; do not add a backend adapter service.
- Keep PostgreSQL identifiers lowercase snake case.
- Do not expose PostgreSQL or the API through nginx except at the local `/api`
  proxy.
- Keep sample data fictional or from recognizable, public company tickers; do
  not present generated prices as real market data.

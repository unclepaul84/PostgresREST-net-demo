---
name: expose-demo
description: Start this PostgresREST-net demo and expose only its nginx web endpoint through a temporary public tunnel. Use when a user asks to run, preview, share, publish, or tunnel this demo over the internet.
---

# Expose the demo

Use the repository's Compose stack and existing nginx `/api` proxy. Never
publish PostgreSQL or the API's host port directly.

## Start and verify the stack

From the repository root:

```bash
docker info
docker compose config
docker compose up --build -d
docker compose ps
```

Wait until PostgreSQL is healthy and all four services are running. Read
`WEB_PORT` from the environment; it defaults to `3000`.

Verify the local web and API routes:

```bash
curl --fail "http://127.0.0.1:${WEB_PORT:-3000}/"
curl --fail -D - "http://127.0.0.1:${WEB_PORT:-3000}/api/positions?limit=1&offset=0"
```

The API response must be JSON and include `X-Total-Count`. If the Docker
host's published ports are unusable, keep the stack running and verify the
same routes inside the web container with `docker compose exec -T web`.

## Open a temporary tunnel

Prefer a provider already installed and authenticated in the session. For an
unauthenticated Cloudflare Quick Tunnel, run it as a detached process:

```bash
cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:${WEB_PORT:-3000}"
```

If Cloudflare is unavailable or rate-limited, run LocalTunnel from a
temporary container on the Compose network. This also works when host-to-Docker
port forwarding is unavailable:

```bash
web_container="$(docker compose ps -q web)"
network="$(docker inspect "$web_container" \
  --format '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}}{{end}}')"

docker rm -f ideal-spoon-tunnel 2>/dev/null || true
docker run -d \
  --name ideal-spoon-tunnel \
  --network "$network" \
  node:22-alpine \
  npx --yes localtunnel@2.0.2 --port 80 --local-host web

docker logs ideal-spoon-tunnel
```

Capture and report the public URL printed by the tunnel process. Treat it as
temporary; it is not guaranteed to persist after the process, container, or
session ends.

## Verify the public URL

Replace `<PUBLIC_URL>` with the printed URL:

```bash
curl --fail -H 'bypass-tunnel-reminder: true' "<PUBLIC_URL>/"
curl --fail -D - -H 'bypass-tunnel-reminder: true' \
  "<PUBLIC_URL>/api/positions?limit=2&offset=0"
```

Confirm the page and position data are returned, and confirm the API response
still has `X-Total-Count`. Check the latest ticker values twice, several
seconds apart, to confirm simulated quote updates continue through the public
API.

## Safety and cleanup

- This demo has unauthenticated, writable endpoints and local-demo credentials.
  Never add real, confidential, or personal data.
- Expose only the web service. Ports `8080` and `5432` must not be tunneled.
- Tell the user that the URL is publicly reachable and temporary.
- To stop sharing, terminate the tunnel process or run
  `docker rm -f ideal-spoon-tunnel`.
- To stop the demo, run `docker compose down`. Add `--volumes` only when the
  sample database should be reset.

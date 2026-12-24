# n8n Production Starter (MIT) — Hardened Self-Hosted Docker Compose Stack

[![License: MIT](https://img.shields.io/badge/License-MIT-1f6feb.svg)](./LICENSE)
[![n8n Pinned](https://img.shields.io/badge/n8n-3.4.4%20(3.4.5%20ready)-ea4b71.svg)](https://github.com/n8n-io/n8n/releases)
[![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17--alpine-336791.svg)](https://www.postgresql.org/)
[![StackGuard Audited](https://stackguard.oriancy.com/badge.svg)](https://stackguard.oriancy.com/n8n-workflow-security-audit.html)

Hardened, minimal **Docker Compose** starter for self-hosted **n8n** in Queue Mode with **PostgreSQL 17**, **Redis 7**, and **Caddy 2** automatic HTTPS — built to eliminate the three silent failures most tutorials ship (SQLite locks, exposed Docker/UFW ports, and unpinned `:latest` breaks).

> **Shipping this stack to a client? Audit it with [StackGuard](https://stackguard.oriancy.com/)** before you hand it over. It checks n8n JSON, MCP configs, Docker Compose and reverse proxies on your machine, with nothing uploaded:
>
> ```bash
> npx @oriancy/stackguard .
> ```
>
> No terminal? Use the [browser checker](https://stackguard.oriancy.com/checker.html). Need workflows? See the [5 MIT n8n templates](https://github.com/oriancy/n8n-production-templates).

---

- **Zero exposed database or cache ports** — PostgreSQL 17 and Redis 7 run strictly on an isolated `internal: true` Docker network (immune to Docker's UFW bypass on `5432`/`6379`/`5678`).
- **Pinned container tags** — `docker.n8n.io/n8nio/n8n:3.4.4`, `postgres:17-alpine`, `redis:7-alpine`, `caddy:2-alpine` (no `:latest`). Includes tested `3.4.4 → 3.4.5` upgrade checklist below.
- **Hardened container defaults** — non-root users, `read_only: true`, `no-new-privileges:true`, `cap_drop: [ALL]`, memory limits, healthchecks, and JSON log rotation.
- **Automatic HTTPS + security headers** — Caddy terminates TLS on `80/443` (TCP + HTTP/3 UDP) with HSTS, `X-Content-Type-Options`, `X-Frame-Options`, and `admin off`.
- **Audited clean** — passes local verification (`node --test`), `0` findings in [StackGuard](https://stackguard.oriancy.com/n8n-workflow-security-audit.html), and `0` findings in GitHub Actions CI hardening.

---

## 3-Command Quickstart

> Prerequisites: Linux VPS (4 GB+ RAM recommended for queue mode), Docker Engine + Docker Compose v2, and a DNS `A`/`AAAA` record pointing `N8N_DOMAIN` to your server.

```bash
# 1. Clone the starter and create your local .env (ignored by git)
git clone https://github.com/oriancy/n8n-production-starter.git && cd n8n-production-starter
cp starter.env.example .env && chmod 600 .env

# 2. Generate strong secrets and set your domain/email in .env
sed -i "s|n8n.yourdomain.com|n8n.example.com|" .env
sed -i "s|ops@yourdomain.com|ops@example.com|" .env
sed -i "s|REPLACE_WITH_OPENSSL_RAND_HEX_24|$(openssl rand -hex 24)|" .env
sed -i "s|REPLACE_WITH_OPENSSL_RAND_HEX_24|$(openssl rand -hex 24)|" .env
sed -i "s|REPLACE_WITH_OPENSSL_RAND_HEX_32|$(openssl rand -hex 32)|" .env

# 3. Initialize non-root volume ownership, validate config, and start the stack
sudo ./scripts/00-init-volumes.sh && docker compose config --quiet && docker compose up -d
```

> **Note on non-root named volumes:** `scripts/00-init-volumes.sh` is idempotent and pre-creates every named volume with exact non-root UIDs (`70:70` for `postgres`, `999:999` for `redis`, `1000:1000` for `n8n` and `caddy`) so `read_only: true` containers boot cleanly with zero `Permission denied` errors on a fresh Docker host.

Verify all local security invariants without Docker:

```bash
node --test scripts/verify-starter.mjs
```

---

## Architecture Overview

```text
Internet (:80 / :443)
   │
   ▼
[ Caddy 2 ] ── edge network (egress, 0 app ports) ──▶ [ n8n main :5678 ] + [ n8n-worker ]
                                                                │
                                                    internal: true (zero egress, 0 host ports)
                                                      ┌─────────┴─────────┐
                                                      ▼                   ▼
                                               [ Postgres 17 ]       [ Redis 7 ]
```

| Service | Image | Networks | Exposed Host Ports | Memory Limit | Role |
|---|---|---|---|---|---|
| `caddy` | `caddy:2-alpine` | `edge` | `80`, `443` (TCP/UDP) | `128m` | Auto-TLS + security headers |
| `n8n` | `docker.n8n.io/n8nio/n8n:3.4.4` | `internal`, `edge` | None | `1280m` | UI, webhooks & queue scheduler |
| `n8n-worker` | `docker.n8n.io/n8nio/n8n:3.4.4` | `internal`, `edge` | None | `1024m` | BullMQ worker (`--concurrency=4`, outbound API egress) |
| `postgres` | `postgres:17-alpine` | `internal` (`internal: true`) | None | `768m` | Primary n8n database |
| `redis` | `redis:7-alpine` | `internal` (`internal: true`) | None | `256m` | BullMQ queue (`--requirepass`, `noeviction`) |

### Tested Upgrade Note (`n8n 3.4.4 → 3.4.5 / 3.5.x+`)

This starter pins `docker.n8n.io/n8nio/n8n:3.4.4`. `n8n@3.4.5` shipped on `2026-12-07` — upgrade intentionally instead of using `:latest`:

1. Take a PostgreSQL dump + verify your `N8N_ENCRYPTION_KEY` backup first.
2. Replace `3.4.4` with `3.4.5` on both `n8n` and `n8n-worker` in `docker-compose.yml`.
3. Run `docker compose pull n8n n8n-worker && docker compose up -d` and verify `curl -fsS https://YOUR_DOMAIN/healthz`.

---

## License

[MIT](./LICENSE) — Copyright (c) 2026 Sébastien Borne — EI (d/b/a Oriancy).

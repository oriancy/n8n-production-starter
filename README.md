# n8n Production Starter (MIT)

Hardened, minimal **Docker Compose** starter for self-hosted **n8n** in Queue Mode with **PostgreSQL 17**, **Redis 7**, and **Caddy 2** automatic HTTPS.

- **Zero exposed database or cache ports** — PostgreSQL 17 and Redis 7 run strictly on an isolated `internal: true` Docker network.
- **Pinned container tags** — `docker.n8n.io/n8nio/n8n:3.4.4`, `postgres:17-alpine`, `redis:7-alpine`, `caddy:2-alpine` (no `:latest`).
- **Hardened container defaults** — non-root users, `read_only: true`, `no-new-privileges:true`, `cap_drop: [ALL]`, memory limits, healthchecks, and JSON log rotation.
- **Automatic HTTPS + security headers** — Caddy terminates TLS on `80/443` with HSTS, `X-Content-Type-Options`, `X-Frame-Options`, and `admin off`.
- **Audited clean** — passes local verification (`node --test`), `0` findings in [StackGuard](https://stackguard.oriancy.com/n8n-workflow-security-audit.html), and `0` findings in GitHub Actions CI hardening.

---

## 3-Command Quickstart

> Prerequisites: Linux VPS (4 GB+ RAM recommended for queue mode), Docker Engine + Docker Compose v2, and a DNS `A`/`AAAA` record pointing `N8N_DOMAIN` to your server.

```bash
# 1. Clone the starter and create your local .env (ignored by git)
git clone https://github.com/sebastienborne42/n8n-production-starter.git && cd n8n-production-starter
cp starter.env.example .env && chmod 600 .env

# 2. Generate strong secrets and set your domain in .env
sed -i "s|n8n.yourdomain.com|n8n.example.com|" .env
sed -i "s|REPLACE_WITH_OPENSSL_RAND_HEX_24|$(openssl rand -hex 24)|" .env
sed -i "s|REPLACE_WITH_OPENSSL_RAND_HEX_24|$(openssl rand -hex 24)|" .env
sed -i "s|REPLACE_WITH_OPENSSL_RAND_HEX_32|$(openssl rand -hex 32)|" .env

# 3. Validate config and start the stack
docker compose config --quiet && docker compose up -d
```

> **Note on non-root named volumes:** On a fresh host, Docker initializes empty named volumes owned by `root`. Before the first `docker compose up -d` (or if Postgres/Redis logs a permission error on `/var/lib/postgresql/data` or `/data`), ensure the volume mount points match the container UIDs (`70:70` for `postgres`, `999:999` for `redis`, `1000:1000` for `n8n` and `caddy`).

Verify all local security invariants without Docker:

```bash
node --test scripts/verify-starter.mjs
```

---

## Free Interactive Tools

- **12-Month Cost & ROI Calculator** (Self-Hosted n8n vs n8n Cloud, Make.com, Zapier, Clay, Intercom Fin):
  [stackblueprint.oriancy.com/self-hosted-n8n-cost-calculator-2026.html](https://stackblueprint.oriancy.com/self-hosted-n8n-cost-calculator-2026.html)
- **Free Browser Security Auditor** for n8n workflows, Docker Compose & Caddyfile (100% client-side, zero upload):
  [stackguard.oriancy.com/n8n-workflow-security-audit.html](https://stackguard.oriancy.com/n8n-workflow-security-audit.html)

---

## Architecture Overview

```text
Internet (:80 / :443)
   │
   ▼
[ Caddy 2 ]  ── edge network ──▶  [ n8n main :5678 ]
                                         │
                             internal: true network (no host ports)
                             ┌───────────┼───────────┐
                             ▼           ▼           ▼
                      [ Postgres 17 ] [ Redis 7 ] [ n8n-worker ]
```

| Service | Image | Exposed Host Ports | Memory Limit | Role |
|---|---|---|---|---|
| `caddy` | `caddy:2-alpine` | `80`, `443` (TCP/UDP) | `128m` | Auto-TLS + security headers |
| `n8n` | `docker.n8n.io/n8nio/n8n:3.4.4` | None | `1280m` | UI, webhooks & queue scheduler |
| `n8n-worker` | `docker.n8n.io/n8nio/n8n:3.4.4` | None | `1024m` | BullMQ worker (`--concurrency=4`) |
| `postgres` | `postgres:17-alpine` | None | `768m` | Primary n8n database |
| `redis` | `redis:7-alpine` | None | `256m` | BullMQ queue (`noeviction`) |

---

## Free Starter (MIT) vs Production Blueprint Kits

This repository gives you a clean, hardened Docker Compose foundation under the MIT license. If you want automated encrypted off-site backups, tested disaster recovery drills, host hardening, or complete production n8n workflow systems, the **StackBlueprint Production Kits** build directly on top of this stack:

| Capability | Free Starter (This Repo · MIT) | Individual Production Kits (`$49` one-time) | All-Access Bundle (`$99` one-time · Save `$48`) |
|---|---|---|---|
| Hardened Compose (`n8n` + Postgres 17 + Redis 7 + Caddy 2) | Included | Included | Included |
| Zero exposed DB/Redis ports + healthchecks + log rotation | Included | Included | Included |
| Ubuntu 24.04 VPS hardening (UFW, SSH, fail2ban) & ops runbook | — | [EP01 · Infrastructure Kit (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep01?s=github) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/go/bundle?s=github) |
| `age`-encrypted PostgreSQL backups to Cloudflare R2 / S3 + daily systemd timer | — | [EP01 · Infrastructure Kit (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep01?s=github) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/go/bundle?s=github) |
| Air-gapped PostgreSQL restore drill + uptime & error alert workflows | — | [EP01 · Infrastructure Kit (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep01?s=github) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/go/bundle?s=github) |
| 4 B2B lead enrichment workflows (Apify MCP + Postgres DLQ replay + budget circuit-breaker) | — | [EP02 · B2B Enrichment Kit (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep02?s=github) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/go/bundle?s=github) |
| Hybrid `pgvector` RAG support stack (6-table RRF SQL, 5 Slack HITL workflows, 20-case eval harness) | — | [EP03 · AI Support RAG Kit (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep03?s=github) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/go/bundle?s=github) |

One-time purchase via Polar.sh — zero recurring fees.

- [Get Infrastructure Kit — `$49`](https://stackblueprint.oriancy.com/go/kit-ep01?s=github)
- [Get B2B Enrichment Kit — `$49`](https://stackblueprint.oriancy.com/go/kit-ep02?s=github)
- [Get AI Support & pgvector RAG Kit — `$49`](https://stackblueprint.oriancy.com/go/kit-ep03?s=github)
- [**Get All-Access Bundle (All 3 Kits) — `$99`**](https://stackblueprint.oriancy.com/go/bundle?s=github)

---

## License

[MIT](./LICENSE) — Copyright (c) 2026 Sébastien Borne — EI (d/b/a Oriancy).

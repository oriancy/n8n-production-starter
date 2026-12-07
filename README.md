# n8n Production Starter (MIT) — Hardened Self-Hosted Docker Compose Stack

[![License: MIT](https://img.shields.io/badge/License-MIT-1f6feb.svg)](./LICENSE)
[![n8n Pinned](https://img.shields.io/badge/n8n-3.4.4%20(3.4.5%20ready)-ea4b71.svg)](https://github.com/n8n-io/n8n/releases)
[![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17--alpine-336791.svg)](https://www.postgresql.org/)
[![StackGuard Audited](https://img.shields.io/badge/StackGuard-0%20findings-16a34a.svg)](https://stackguard.oriancy.com/n8n-workflow-security-audit.html)

Hardened, minimal **Docker Compose** starter for self-hosted **n8n** in Queue Mode with **PostgreSQL 17**, **Redis 7**, and **Caddy 2** automatic HTTPS — built to eliminate the three silent failures most tutorials ship (SQLite locks, exposed Docker/UFW ports, and unpinned `:latest` breaks).

> **Need Production Monitoring, Automated R2 Backups &amp; 13 Hardened Workflows?**
> Upgrade to the **[StackBlueprint Production Kit ($49 one-time)](https://stackblueprint.oriancy.com/go/kit-ep01?s=github-top)** or the **[All-Access Bundle — All 3 Kits ($99 · Save $48)](https://stackblueprint.oriancy.com/go/bundle?s=github-top)** (14-day Polar.sh guarantee, zero recurring fees).
> Planning your VPS? Size RAM, vCPU &amp; 12-month savings vs Zapier/Make/n8n Cloud in our **[Free n8n Cost &amp; VPS RAM Calculator →](https://stackblueprint.oriancy.com/calculator.html?s=github-top)**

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

## Watch the 10-Minute Step-by-Step Production Build

<!-- Swap href to https://youtu.be/<EP01_VIDEO_ID> on 09/12 once StackBlueprint EP01 is public -->
[![Watch the 10-Min Production Build — Self-Host n8n for $6–9/mo (Postgres 17, Caddy Auto-SSL, R2 Backups)](./assets/ep01-walkthrough-thumb.png)](https://stackblueprint.oriancy.com/?s=github-video#kits)

*Covers Ubuntu 24.04 firewall hardening (the Docker/UFW port 5678 trap), PostgreSQL 17 + Redis 7 queue mode, Caddy automatic HTTPS, `age`-encrypted Cloudflare R2 backups, and an air-gapped restore drill that prints `PASS`.*

---

## Free Interactive Tools & Guides

- **n8n Cost & VPS RAM Calculator** (Size RAM/vCPU/Queue workers & compare Zapier, Make, n8n Cloud vs Self-Hosted VPS):
  [stackblueprint.oriancy.com/calculator.html](https://stackblueprint.oriancy.com/calculator.html?s=github)
- **Self-Hosted n8n vs Zapier, Make & n8n Cloud (2026 Comparison)**:
  [stackblueprint.oriancy.com/n8n-self-hosted-vs-zapier-make.html](https://stackblueprint.oriancy.com/n8n-self-hosted-vs-zapier-make.html?s=github)
- **Free Browser Security Auditor** for n8n workflows, Docker Compose & Caddyfile (100% client-side, zero upload):
  [stackguard.oriancy.com/n8n-workflow-security-audit.html](https://stackguard.oriancy.com/n8n-workflow-security-audit.html?s=github)
- **Architecture Deep-Dives**:
  [Docker Compose + Postgres 17 + Redis Guide](https://stackblueprint.oriancy.com/n8n-docker-compose-postgres-redis-guide.html?s=github) · [Cloudflare R2 Backup & Restore Drill Guide](https://stackblueprint.oriancy.com/n8n-postgres-backup-restore-r2-guide.html?s=github) · [n8n vs Clay Growth ($495/mo)](https://stackblueprint.oriancy.com/n8n-vs-clay-2026.html?s=github)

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

### Tested Upgrade Note (`n8n 3.4.4 → 3.4.5+`)

This starter pins `docker.n8n.io/n8nio/n8n:3.4.4` to match the EP01 video walkthrough. `n8n@3.4.5` shipped on `2026-12-07` — upgrade intentionally instead of using `:latest`:

1. Take a PostgreSQL dump + verify your `N8N_ENCRYPTION_KEY` backup first.
2. Replace `3.4.4` with `3.4.5` on both `n8n` and `n8n-worker` in `docker-compose.yml`.
3. Run `docker compose pull n8n n8n-worker && docker compose up -d` and verify `curl -fsS https://YOUR_DOMAIN/healthz`.

---

## Free Starter (MIT) vs Production Blueprint Kits (`$49` / `$99`)

This repository gives you a clean, hardened Docker Compose foundation under the MIT license. If you want automated encrypted off-site backups, tested disaster recovery drills, Ubuntu VPS hardening scripts, or complete production n8n workflow systems with on-canvas Sticky Notes, the **StackBlueprint Production Kits** build directly on top of this stack:

| Capability | Free Starter (This Repo · MIT) | Individual Kits (`$49` one-time) | All-Access Bundle (`$99` · Save `$48`) |
|---|---|---|---|
| Hardened Compose (`read_only`, `cap_drop: [ALL]`, `internal: true`, healthchecks) | Included | Included (+ `pids_limit` & CPU caps) | Included |
| Ubuntu 24.04 VPS hardening script (UFW, SSH, fail2ban, 2 GB swap) & Pebble ACME test | — | [EP01 · Infrastructure Kit v1.1 (`$49`)](https://stackblueprint.oriancy.com/?s=github#kits) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/?s=github#kits) |
| `age`-encrypted PostgreSQL backups to Cloudflare R2 / S3 + daily `systemd` timer | — | [EP01 · Infrastructure Kit v1.1 (`$49`)](https://stackblueprint.oriancy.com/?s=github#kits) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/?s=github#kits) |
| Air-gapped PostgreSQL restore drill (`PASS`/`FAIL`) + **4 ops workflows** (watchdog, PII-safe error alerter, R2 freshness monitor, GitHub release digest — all with Sticky Notes) | — | [EP01 · Infrastructure Kit v1.1 (`$49`)](https://stackblueprint.oriancy.com/?s=github#kits) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/?s=github#kits) |
| **4 B2B lead enrichment workflows** (DNS/MX pre-gate, Apify MCP waterfall, 429 retry sub-workflow, Postgres DLQ one-click replay, hard daily spend circuit-breaker) | — | [EP02 · B2B Enrichment Kit v2 (`$49`)](https://stackblueprint.oriancy.com/?s=github#kits) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/?s=github#kits) |
| **Hybrid `pgvector` RAG support stack** (6-table RRF SQL, 5 Slack HITL & cited-reply workflows, 20-case eval harness) | — | [EP03 · AI Support RAG Kit v3 (`$49`)](https://stackblueprint.oriancy.com/?s=github#kits) | [All-Access Bundle (`$99`)](https://stackblueprint.oriancy.com/?s=github#kits) |

One-time purchase via Polar.sh — zero recurring fees. Inspect full archive contents and compare tiers at [stackblueprint.oriancy.com/#kits](https://stackblueprint.oriancy.com/?s=github#kits):

- [Compare All Kits & Archive Contents (`#kits`)](https://stackblueprint.oriancy.com/?s=github#kits)
- [Direct Checkout — EP01 Infrastructure Kit v1.1 (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep01?s=github)
- [Direct Checkout — EP02 B2B Enrichment Kit v2 (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep02?s=github)
- [Direct Checkout — EP03 AI Support & pgvector RAG Kit v3 (`$49`)](https://stackblueprint.oriancy.com/go/kit-ep03?s=github)
- [**Direct Checkout — All-Access Bundle (All 3 Kits) — `$99` (Save `$48`)**](https://stackblueprint.oriancy.com/go/bundle?s=github)

---

## License

[MIT](./LICENSE) — Copyright (c) 2026 Sébastien Borne — EI (d/b/a Oriancy).

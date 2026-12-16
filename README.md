# n8n Production Starter (MIT) — Hardened Self-Hosted Docker Compose Stack

[![License: MIT](https://img.shields.io/badge/License-MIT-1f6feb.svg)](./LICENSE)
[![n8n Pinned](https://img.shields.io/badge/n8n-3.4.4%20(3.4.5%20ready)-ea4b71.svg)](https://github.com/n8n-io/n8n/releases)
[![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17--alpine-336791.svg)](https://www.postgresql.org/)
[![StackGuard Audited](https://stackguard.oriancy.com/badge.svg)](https://stackguard.oriancy.com/n8n-workflow-security-audit.html)

Hardened, minimal **Docker Compose** starter for self-hosted **n8n** in Queue Mode with **PostgreSQL 17**, **Redis 7**, and **Caddy 2** automatic HTTPS — built to eliminate the three silent failures most tutorials ship (SQLite locks, exposed Docker/UFW ports, and unpinned `:latest` breaks).

> **[5 Free Audited n8n Templates (MIT JSON)](https://stackblueprint.oriancy.com/templates/index.html?s=gh-starter)** · **[Free n8n Cost & VPS RAM Calculator](https://stackblueprint.oriancy.com/calculator.html?s=gh-starter)** · **[Clay vs Apify/Instantly Calculator](https://stackblueprint.oriancy.com/outbound-enrichment-cost-calculator-2026.html?s=gh-starter)** · **[MCP Hosting (Railway vs VPS)](https://stackblueprint.oriancy.com/mcp-hosting-cost-calculator-2026.html?s=gh-starter)** · **[HubSpot Starter vs Pro Sync](https://stackblueprint.oriancy.com/n8n-hubspot-crm-sync-calculator-2026.html?s=gh-starter)** · **[Production Stack Hub](https://stackblueprint.oriancy.com/stack.html?s=gh-starter)**

---

## Free (MIT Open Source) vs. Pro / Production Kits (One-Time License, Zero Subscription)

This repository is MIT-licensed and provides a complete hardened Docker Compose foundation for self-hosted n8n in Queue Mode. Optional **StackBlueprint Production Kits** add automated encrypted R2/S3 backups, tested restore drills, Ubuntu VPS hardening scripts, and production workflow systems under a one-time license (no recurring subscription).

| Capability | Free Starter (MIT · `$0`) | Individual Kit (`$49` one-time) | All-Access 3-Kit Bundle (`$99` one-time) |
|---|:---:|:---:|:---:|
| Hardened Compose (`read_only`, `cap_drop: [ALL]`, `internal: true`), Caddy Auto-HTTPS, `3.4.4` pin + `3.4.5` upgrade checklist | Included | Included (+ `pids_limit` & CPU caps) | Included |
| Ubuntu 24.04 VPS hardening script (UFW, SSH, fail2ban, swap) & Pebble ACME test | — | EP01 Infra Kit v1.2 | Included |
| `age`-encrypted PostgreSQL backups to Cloudflare R2 / S3 (`systemd` timer) + air-gapped restore drill (`PASS`/`FAIL`) + **4 ops workflows** | — | EP01 Infra Kit v1.2 | Included |
| **4 B2B lead enrichment workflows** (DNS/MX pre-gate, Apify MCP waterfall, 429 retry, Postgres DLQ replay, daily spend circuit-breaker) | — | EP02 Enrichment Kit v2.1 | Included |
| **Hybrid `pgvector` RAG support stack** (6-table RRF SQL, 5 Slack HITL & cited-reply workflows, 20-case eval harness) | — | EP03 Support RAG Kit v3.1 | Included |
| Total workflows & archive license | Compose foundation (MIT) | 4–5 workflows per kit | All 3 kits (`13` workflows · save `$48`) |

- **Free browser tools (0 signup):** [n8n Cost & VPS RAM Calculator](https://stackblueprint.oriancy.com/calculator.html?s=gh-starter) · [Compose Generator](https://stackblueprint.oriancy.com/compose-generator.html?s=gh-starter) · [Readiness Check](https://stackblueprint.oriancy.com/readiness-check.html?s=gh-starter)
- **Full kit contents & licensing (`$49` per kit / `$99` All-Access Bundle, one-time):** [stackblueprint.oriancy.com/#kits](https://stackblueprint.oriancy.com/?s=gh-starter#kits)
- **Billing terms:** One-time purchase via Polar.sh (Merchant of Record, VAT/Sales Tax invoice, instant ZIP download, 14-day refund policy, zero recurring fees).

<details>
<summary><strong>Sample Output Preview — Real Kit v1.2 Deliverables (0 email required: <code>restore-drill.sh PASS</code>, hardened queue Compose &amp; <code>3.4.4 → 3.4.5</code> upgrade checklist)</strong></summary>

```bash
# 1. scripts/03-restore-drill.sh (air-gapped PostgreSQL 17 verification — real CI output)
$ npm run validate && ./scripts/03-restore-drill.sh
PASS Bash syntax
PASS Compose YAML (hardened non-root, read_only, cap_drop: ALL, internal: true)
PASS Image pins (compose defaults = .env.example, zero :latest)
PASS n8n workflow JSON, Sticky Notes & connections (13/13 valid)
[restore-drill] Decrypted latest .dump.age via age identity key -> restored into disposable postgres:17-alpine
[restore-drill] Verified schema + row counts (workflow_entity, credentials_entity, execution_entity) -> PASS
```

```yaml
# 2. Hardened queue Compose excerpt (n8n-production-kit-v1.2/docker-compose.yml — 207 lines)
x-hardening: &hardening
  read_only: true
  security_opt: ["no-new-privileges:true"]
  cap_drop: [ALL]
x-n8n: &n8n
  <<: *hardening
  image: "${N8N_IMAGE:-docker.n8n.io/n8nio/n8n:3.4.4}"
  user: "1000:1000"
  pids_limit: 256
  environment:
    EXECUTIONS_MODE: queue
    N8N_SECURE_COOKIE: "true"
    N8N_RUNNERS_ENABLED: "true"
  # postgres:17-alpine (70:70) & redis:7-alpine (999:999) attach only to internal: true (0 host ports)
```

```text
# 3. Tested n8n 3.4.4 -> 3.4.5 upgrade checklist (included in README.md & workflows)
[1] Run ./scripts/02-backup-r2.sh && verify N8N_ENCRYPTION_KEY offline backup
[2] Pin N8N_IMAGE=docker.n8n.io/n8nio/n8n:3.4.5 in .env (both n8n & n8n-worker)
[3] docker compose pull n8n n8n-worker && docker compose up -d
[4] curl -fsS https://$N8N_DOMAIN/healthz/readiness -> {"status":"ok"}
```

</details>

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

## Watch the 10-Minute Step-by-Step Production Build

[![Watch the 10-Min Production Build — Self-Host n8n for $6–9/mo (Postgres 17, Caddy Auto-SSL, R2 Backups)](./assets/ep01-walkthrough-thumb.png)](https://youtu.be/85Q2WB0Wk1I)

**[Watch EP01 on YouTube →](https://youtu.be/85Q2WB0Wk1I)** · **[Get the Complete Production Kit v1.2 ($49) or All-Access Bundle →](https://stackblueprint.oriancy.com/?s=github-video#kits)**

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

This starter pins `docker.n8n.io/n8nio/n8n:3.4.4` to match the EP01 video walkthrough. `n8n@3.4.5` shipped on `2026-12-07` — upgrade intentionally instead of using `:latest`:

1. Take a PostgreSQL dump + verify your `N8N_ENCRYPTION_KEY` backup first.
2. Replace `3.4.4` with `3.4.5` on both `n8n` and `n8n-worker` in `docker-compose.yml`.
3. Run `docker compose pull n8n n8n-worker && docker compose up -d` and verify `curl -fsS https://YOUR_DOMAIN/healthz`.

---

## Production Blueprint Kits Reference

See the comparison table above or inspect full archive manifests, workflow inventories, and one-time licensing (`$49` individual kits / `$99` All-Access 3-Kit Bundle, zero subscription) at [stackblueprint.oriancy.com/#kits](https://stackblueprint.oriancy.com/?s=gh-starter#kits).

---

## License

[MIT](./LICENSE) — Copyright (c) 2026 Sébastien Borne — EI (d/b/a Oriancy).

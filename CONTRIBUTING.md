# Contributing to `n8n-production-starter`

Thank you for helping keep this self-hosted n8n Docker Compose starter minimal, auditable, and production-hardened.

## Local Verification

Run the offline security and invariant test suite before opening a pull request (no Docker daemon required):

```bash
node --test scripts/verify-starter.mjs
```

If Docker Compose v2 is installed locally, also validate syntax with a dummy `.env` (never commit `.env`):

```bash
docker compose --env-file starter.env.example config --quiet
```

## Non-Negotiable Pull Request Rules

1. **Pin every container image** — never introduce `:latest` tags.
2. **Never publish host ports for `postgres`, `redis`, `n8n`, or `n8n-worker`** — keep them isolated on the `internal: true` Docker network behind Caddy.
3. **Preserve container hardening** — keep non-root `user:`, `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`, `mem_limit`, healthchecks, and JSON log rotation (`10m × 3`).
4. **Never commit secrets or real domains** — `.env*` files are blocked by `.gitignore` and CI.
5. **Keep PRs focused and small** — one clear improvement or version bump per pull request.

Questions or security reports: `support@oriancy.com`.

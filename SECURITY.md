# Security Policy

## Supported Versions

Security hardening updates apply to the `main` branch of `n8n-production-starter` and its pinned container tags (`n8n:3.4.4`, `postgres:17-alpine`, `redis:7-alpine`, `caddy:2-alpine`).

## Reporting a Vulnerability

Please report suspected security issues privately by emailing **support@oriancy.com** with:
- A clear description of the misconfiguration, container escape, or template flaw
- Minimal steps to reproduce (without sharing live credentials or production secrets)

We acknowledge security reports within 2 business days and coordinate fixes before public disclosure.

## Built-In Hardening Invariants

Every change to this repository is verified automatically in CI (`node --test scripts/verify-starter.mjs`) against the following baseline:
- **Zero exposed internal ports**: `postgres` (`5432`), `redis` (`6379`), and `n8n` (`5678`) never publish host ports and communicate strictly over an `internal: true` Docker network.
- **No `:latest` tags**: All images are explicitly version-pinned.
- **Least-privilege containers**: Non-root UIDs, `read_only: true`, `cap_drop: [ALL]`, `no-new-privileges:true`, memory limits, and JSON log rotation.
- **TLS & security headers**: Caddy automatic HTTPS with `admin off`, HSTS, `X-Content-Type-Options: nosniff`, and `X-Frame-Options`.

Before deploying custom n8n workflows or Compose edits, you can also run a 100% browser-local static audit (zero upload) using [StackGuard](https://stackguard.oriancy.com/n8n-workflow-security-audit.html).

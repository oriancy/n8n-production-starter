#!/usr/bin/env bash
set -euo pipefail
# StackBlueprint n8n Production Starter (MIT) — Idempotent Non-Root Volume Initializer
# Creates Docker Compose named volumes and sets exact non-root ownership so read_only
# containers boot cleanly on a fresh host with zero Permission Denied errors.

cd "$(dirname "$0")/.."

project_name="${COMPOSE_PROJECT_NAME:-$(basename "$PWD" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9_-]+//g')}"

specs=(
  "postgres_data:70:70"
  "redis_data:999:999"
  "n8n_data:1000:1000"
  "caddy_data:1000:1000"
  "caddy_config:1000:1000"
)

for spec in "${specs[@]}"; do
  vol="${spec%%:*}"
  uid_gid="${spec#*:}"
  full_vol="${project_name}_${vol}"
  docker volume create \
    --label "com.docker.compose.project=${project_name}" \
    --label "com.docker.compose.volume=${vol}" \
    "${full_vol}" >/dev/null
  docker run --rm -v "${full_vol}:/target" alpine:3.21 \
    sh -ec "chown -R ${uid_gid} /target && chmod 700 /target"
  printf '[OK] %s -> %s\n' "${full_vol}" "${uid_gid}"
done

echo 'Non-root named volumes initialized cleanly.'

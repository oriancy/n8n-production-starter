import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function walkFiles(dir, relBase = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') {
      continue;
    }
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkFiles(full, rel)));
    } else {
      results.push(rel);
    }
  }
  return results;
}

function splitComposeServices(yamlText) {
  const servicesIdx = yamlText.indexOf('\nservices:\n');
  assert.ok(servicesIdx !== -1, 'docker-compose.yml must define top-level services:');
  const rest = yamlText.slice(servicesIdx + '\nservices:\n'.length);
  const nextTopLevel = rest.search(/^[a-z0-9_-]+:/m);
  const servicesBlock = nextTopLevel === -1 ? rest : rest.slice(0, nextTopLevel);

  const serviceMap = new Map();
  let current = null;
  for (const line of servicesBlock.split('\n')) {
    const m = /^  ([a-z0-9_-]+):\s*$/.exec(line);
    if (m) {
      current = m[1];
      serviceMap.set(current, []);
    } else if (current) {
      serviceMap.get(current).push(line);
    }
  }
  return new Map([...serviceMap.entries()].map(([k, v]) => [k, v.join('\n')]));
}

test('required starter files exist and no .env* file is tracked or present', async () => {
  const files = await walkFiles(ROOT);

  for (const required of [
    'docker-compose.yml',
    'Caddyfile',
    'starter.env.example',
    'LICENSE',
    'README.md',
    '.gitignore',
    '.github/workflows/ci.yml',
    '.github/FUNDING.yml',
    'SECURITY.md',
    'CONTRIBUTING.md',
    'scripts/00-init-volumes.sh',
    'scripts/verify-starter.mjs',
  ]) {
    assert.ok(files.includes(required), `Missing required starter file: ${required}`);
  }

  for (const file of files) {
    const base = path.basename(file);
    assert.ok(
      !base.startsWith('.env'),
      `Forbidden hidden .env* file found in repository: ${file}`,
    );
  }
});

test('docker-compose.yml pins all images and exposes zero database/cache/n8n host ports', async () => {
  const compose = await readFile(path.join(ROOT, 'docker-compose.yml'), 'utf8');
  const services = splitComposeServices(compose);

  for (const requiredService of ['postgres', 'redis', 'n8n', 'n8n-worker', 'caddy']) {
    assert.ok(services.has(requiredService), `Missing required service: ${requiredService}`);
  }

  // Zero :latest tags anywhere
  assert.doesNotMatch(compose, /image:\s*\S+:latest\b/i, 'Unpinned :latest image tag is forbidden');

  // Pin verification
  assert.match(services.get('postgres'), /image:\s*postgres:17-alpine\b/);
  assert.match(services.get('redis'), /image:\s*redis:7-alpine\b/);
  assert.match(services.get('caddy'), /image:\s*caddy:2-alpine\b/);
  assert.match(services.get('n8n'), /image:\s*docker\.n8n\.io\/n8nio\/n8n:3\.4\.4\b/);
  assert.match(services.get('n8n-worker'), /image:\s*docker\.n8n\.io\/n8nio\/n8n:3\.4\.4\b/);

  // Zero host ports on postgres, redis, n8n, n8n-worker
  for (const internalOnly of ['postgres', 'redis', 'n8n', 'n8n-worker']) {
    const block = services.get(internalOnly);
    assert.doesNotMatch(block, /^\s+ports:/m, `${internalOnly} must never publish host ports`);
  }

  // Zero host exposure of 5432, 6379, or 5678 anywhere in compose
  assert.doesNotMatch(compose, /["']?(?:0\.0\.0\.0:)?5432:5432["']?/);
  assert.doesNotMatch(compose, /["']?(?:0\.0\.0\.0:)?6379:6379["']?/);
  assert.doesNotMatch(compose, /["']?(?:0\.0\.0\.0:)?5678:5678["']?/);

  // Internal network is explicitly isolated; postgres & redis stay internal-only,
  // while n8n and n8n-worker attach to [internal, edge] for outbound API egress with zero host ports.
  assert.match(compose, /networks:\n\s+internal:\n\s+internal:\s*true/);
  for (const dbSvc of ['postgres', 'redis']) {
    const block = services.get(dbSvc);
    assert.match(block, /networks:\n\s+- internal\b/);
    assert.doesNotMatch(block, /- edge\b/, `${dbSvc} must never attach to edge network`);
  }
  for (const appSvc of ['n8n', 'n8n-worker']) {
    const block = services.get(appSvc);
    assert.match(block, /networks:\n\s+- internal\n\s+- edge\b/, `${appSvc} must attach to [internal, edge] for outbound egress`);
    assert.match(block, /N8N_BLOCK_ENV_ACCESS_IN_NODE:\s*\$\{N8N_BLOCK_ENV_ACCESS_IN_NODE:-false\}/);
  }
});

test('every service enforces restart policy, healthcheck, non-root user, read_only, no-new-privileges, mem_limit, and log rotation', async () => {
  const compose = await readFile(path.join(ROOT, 'docker-compose.yml'), 'utf8');
  const services = splitComposeServices(compose);

  assert.match(compose, /max-size:\s*"10m"/);
  assert.match(compose, /max-file:\s*"3"/);

  for (const [name, block] of services.entries()) {
    assert.match(block, /restart:\s*unless-stopped/, `${name}: missing restart: unless-stopped`);
    assert.match(block, /healthcheck:/, `${name}: missing healthcheck`);
    assert.match(block, /user:\s*"\d+:\d+"/, `${name}: missing non-root user`);
    assert.match(block, /read_only:\s*true/, `${name}: missing read_only: true`);
    assert.match(block, /no-new-privileges:true/, `${name}: missing no-new-privileges:true`);
    assert.match(block, /mem_limit:\s*\d+m/, `${name}: missing mem_limit`);
    assert.match(block, /max-size:\s*"10m"/, `${name}: missing JSON log rotation max-size`);
    assert.match(block, /max-file:\s*"3"/, `${name}: missing JSON log rotation max-file`);
    assert.doesNotMatch(block, /privileged:\s*true/, `${name}: privileged container forbidden`);
    assert.doesNotMatch(block, /docker\.sock/, `${name}: docker socket mount forbidden`);
    assert.doesNotMatch(block, /network_mode:\s*host/, `${name}: host network forbidden`);
  }

  // Required n8n security environment variables
  assert.match(compose, /N8N_ENCRYPTION_KEY:\s*\$\{N8N_ENCRYPTION_KEY:\?/);
  assert.match(compose, /N8N_SECURE_COOKIE:\s*"true"/);
});

test('Caddyfile enables automatic HTTPS and sets strict security headers', async () => {
  const caddy = await readFile(path.join(ROOT, 'Caddyfile'), 'utf8');

  assert.match(caddy, /admin off/);
  assert.match(caddy, /email\s+\{\$ACME_EMAIL/);
  assert.doesNotMatch(caddy, /auto_https\s+off/i, 'Automatic HTTPS must stay enabled');
  assert.doesNotMatch(caddy, /^\s*http:\/\//m, 'Cleartext HTTP site block is forbidden');
  assert.doesNotMatch(caddy, /tls_insecure_skip_verify/i, 'TLS verification must not be skipped');
  assert.match(caddy, /Strict-Transport-Security\s+"max-age=\d+/);
  assert.match(caddy, /X-Content-Type-Options\s+"nosniff"/);
  assert.match(caddy, /X-Frame-Options\s+"(?:SAMEORIGIN|DENY)"/);
  assert.match(caddy, /reverse_proxy\s+n8n:5678/);
});

test('repository contains zero hardcoded secrets, tokens, or private keys', async () => {
  const files = await walkFiles(ROOT);
  const secretPatterns = [
    /\bsk-[A-Za-z0-9_-]{20,}\b/,
    /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bpolar_(?:oat|sk)_[A-Za-z0-9_-]{16,}\b/,
    /-----BEGIN (?:RSA |EC |OPENSSH |AGE )?PRIVATE KEY-----/,
    /(?:DB_POSTGRESDB_PASSWORD|REDIS_PASSWORD|N8N_ENCRYPTION_KEY)=[a-f0-9]{32,}\b/i,
  ];

  for (const rel of files) {
    const content = await readFile(path.join(ROOT, rel), 'utf8');
    for (const pattern of secretPatterns) {
      assert.doesNotMatch(
        content,
        pattern,
        `Potential secret matched ${pattern} in ${rel}`,
      );
    }
    const legacyHandle = ['sebastien', 'borne42'].join('');
    assert.ok(
      !content.toLowerCase().includes(legacyHandle),
      `Legacy personal handle found in ${rel} — use oriancy`,
    );
  }
});

test('CI workflow is hardened with minimal permissions, SHA-pinned actions, and persist-credentials: false', async () => {
  const ci = await readFile(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');

  assert.match(ci, /permissions:\n\s+contents:\s*read/);
  assert.match(ci, /persist-credentials:\s*false/);
  assert.match(ci, /timeout-minutes:\s*\d+/);

  const usesLines = [...ci.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1]);
  assert.ok(usesLines.length >= 2, 'CI must pin checkout and setup-node actions');
  for (const ref of usesLines) {
    assert.match(
      ref,
      /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[a-f0-9]{40}$/,
      `GitHub Action must be pinned to a 40-hex commit SHA: ${ref}`,
    );
  }
});

import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { writeSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

// Runs inside the isolated Next.js container. The host mounts:
//   /app/src  (read-only learner project, Next's src/ directory)
//   /app/checks.json (read-only check list)
// Dependencies live at /opt/next-runtime/node_modules; /app/node_modules is a symlink to them.
// The host passes a random result marker in env; the runner emits one marker-prefixed stdout
// line. Learner processes never receive it (see learnerEnv below).

const APP_DIR = '/app';
const CHECKS_PATH = '/app/checks.json';
const RESULT_MARKER = process.env.PROGINONE_RESULT_MARKER;
const MAX_DURATION_MS = Number(process.env.PROGINONE_MAX_DURATION_MS ?? 180_000);
const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const NEXT_BIN = '/opt/next-runtime/node_modules/.bin/next';
const CHECK_TIMEOUT_MS = 10_000;
const START_TIMEOUT_MS = 30_000;
const LOG_MAX = 50_000;
const BODY_MAX = 500_000;
const HEADER_NAME_MAX = 200;
const HEADER_VALUE_MAX = 10_000;
// The runner (root) runs learner code as the image's `node` user, so the learner cannot touch
// runner state. `/tmp` and `/app/.next` are world-writable tmpfs.
const LEARNER_UID = 1000;
const LEARNER_GID = 1000;
const learnerEnv = {
  PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
  NODE_ENV: 'production',
  HOME: '/tmp',
  XDG_CACHE_HOME: '/tmp/.cache',
  NEXT_TELEMETRY_DISABLED: '1',
};
// setpriv drops all supplementary groups as well as uid/gid before exec.
const LEARNER_LAUNCHER = [
  '/usr/bin/setpriv',
  `--reuid=${LEARNER_UID}`,
  `--regid=${LEARNER_GID}`,
  '--clear-groups',
  '--',
];
const learnerSpawn = {
  cwd: APP_DIR,
  env: learnerEnv,
  stdio: ['ignore', 'pipe', 'pipe'],
};

const log = [];
const logText = (chunk) => {
  log.push(String(chunk));
  let size = 0;
  for (let i = log.length - 1; i >= 0 && size < LOG_MAX; i--) size += log[i].length;
  while (size > LOG_MAX && log.length > 1) size -= log.shift().length;
};
const logString = () => log.join('').slice(-LOG_MAX);

const runProcess = (args) =>
  new Promise((resolve) => {
    const child = spawn(
      LEARNER_LAUNCHER[0],
      [...LEARNER_LAUNCHER.slice(1), NEXT_BIN, ...args],
      learnerSpawn,
    );
    child.stdout.on('data', logText);
    child.stderr.on('data', logText);
    child.on('error', (error) => resolve({ code: -1, error: String(error) }));
    child.on('exit', (code, signal) => resolve({ code: code ?? -1, signal }));
  });

const waitForServer = async (server) => {
  const deadline = performance.now() + START_TIMEOUT_MS;
  let exited = false;
  server.once('exit', () => {
    exited = true;
  });
  server.on('error', (error) => {
    logText(`server error: ${String(error)}\n`);
    exited = true;
  });
  while (!exited && performance.now() < deadline) {
    const remaining = deadline - performance.now();
    if (remaining <= 0) break;
    try {
      await fetch(`${BASE_URL}/`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(Math.max(1, Math.min(remaining, 2_000))),
      });
      return !exited;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  return false;
};

/** Reads at most BODY_MAX bytes and cancels the stream instead of buffering a huge body. */
const readBody = async (response) => {
  if (!response.body) return { body: '', truncated: false };
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  let truncated = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > BODY_MAX) {
        chunks.push(value.subarray(0, BODY_MAX - size));
        truncated = true;
        await reader.cancel();
        break;
      }
      chunks.push(value);
      size += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return { body: Buffer.concat(chunks).toString('utf8'), truncated };
};

const responseHeaders = (headers) => {
  const out = {};
  for (const [name, value] of headers) {
    const key = name.slice(0, HEADER_NAME_MAX);
    const clipped = value.slice(0, HEADER_VALUE_MAX);
    const previous = out[key];
    out[key] = previous ? `${previous}, ${clipped}`.slice(0, HEADER_VALUE_MAX) : clipped;
  }
  return out;
};

/** Synchronous so the line reaches the host before `process.exit`. */
const writeResult = (value) => {
  if (!RESULT_MARKER) throw new Error('PROGINONE_RESULT_MARKER is missing');
  writeSync(1, `${RESULT_MARKER}${JSON.stringify(value)}\n`);
};

/** Peak memory of the cgroup (cgroup v2 first, then v1). */
const peakMemory = async () => {
  for (const path of [
    '/sys/fs/cgroup/memory.peak',
    '/sys/fs/cgroup/memory/memory.max_usage_in_bytes',
  ]) {
    try {
      const value = Number((await readFile(path, 'utf8')).trim());
      if (Number.isFinite(value)) return value;
    } catch {
      // try the next cgroup layout
    }
  }
  return null;
};

const main = async () => {
  const raw = await readFile(CHECKS_PATH, 'utf8');
  const checks = JSON.parse(raw);
  const started = performance.now();
  const deadline = started + MAX_DURATION_MS;
  const buildStarted = performance.now();
  const build = await runProcess(['build']);
  const buildMs = Math.round(performance.now() - buildStarted);
  if (build.code !== 0) {
    writeResult({
      status: 'build_error',
      buildMs,
      peakMemoryBytes: await peakMemory(),
      log: logString(),
    });
    return;
  }

  const startStarted = performance.now();
  const server = spawn(
    LEARNER_LAUNCHER[0],
    [...LEARNER_LAUNCHER.slice(1), NEXT_BIN, 'start', '-p', String(PORT)],
    learnerSpawn,
  );
  server.stdout.on('data', logText);
  server.stderr.on('data', logText);
  const ready = await waitForServer(server);
  const startMs = Math.round(performance.now() - startStarted);
  if (!ready) {
    server.kill('SIGKILL');
    writeResult({
      status: 'start_error',
      buildMs,
      startMs,
      peakMemoryBytes: await peakMemory(),
      log: logString(),
    });
    return;
  }

  const results = [];
  for (const check of checks) {
    const remaining = deadline - performance.now();
    if (remaining <= 0) {
      results.push({ id: check.id, error: '전체 실행 시간 제한을 넘었습니다.' });
      continue;
    }
    const timeout = Math.max(1, Math.min(CHECK_TIMEOUT_MS, remaining));
    try {
      const response = await fetch(`${BASE_URL}${check.path}`, {
        method: check.method ?? 'GET',
        redirect: 'manual',
        ...(check.body === undefined
          ? {}
          : { body: check.body, headers: { 'content-type': 'application/json' } }),
        signal: AbortSignal.timeout(timeout),
      });
      const { body, truncated } = await readBody(response);
      results.push({
        id: check.id,
        statusCode: response.status,
        headers: responseHeaders(response.headers),
        body,
        truncated,
      });
    } catch (error) {
      results.push({ id: check.id, error: error instanceof Error ? error.message : String(error) });
    }
  }

  server.kill('SIGTERM');
  setTimeout(() => server.kill('SIGKILL'), 1_000).unref();
  writeResult({
    status: 'ok',
    buildMs,
    startMs,
    totalMs: Math.round(performance.now() - started),
    peakMemoryBytes: await peakMemory(),
    checks: results,
    log: logString(),
  });
};

main()
  .catch(async (error) => {
    try {
      writeResult({ status: 'runner_error', error: String(error), log: logString() });
    } catch {
      // The host reports a missing result as a crashed run.
    }
  })
  .finally(() => {
    process.exit(0);
  });

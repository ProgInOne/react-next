import { spawn } from 'node:child_process';
import { writeSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

// Runs inside the isolated Next.js container. The host mounts:
//   /app/src  (read-only learner project, Next's src/ directory)
// Dependencies live at /opt/next-runtime/node_modules; /app/node_modules is a symlink to them.
// The host passes checks and a random result marker in env; the runner emits one marker-prefixed
// stdout line. Learner processes never receive either value (see learnerEnv below).

const APP_DIR = '/app';
const RESULT_MARKER = process.env.PROGINONE_RESULT_MARKER;
const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const NEXT_BIN = '/opt/next-runtime/node_modules/.bin/next';
const CHECK_TIMEOUT_MS = 10_000;
const START_TIMEOUT_MS = 30_000;
const LOG_MAX = 50_000;
const BODY_MAX = 500_000;
// The runner (root) owns `/result`; learner code (build and server) runs as the image's `node`
// user so it cannot write the result channel. `/tmp` and `/app/.next` are world-writable tmpfs.
const LEARNER_UID = 1000;
const LEARNER_GID = 1000;
const learnerEnv = {
  PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
  NODE_ENV: 'production',
  HOME: '/tmp',
  XDG_CACHE_HOME: '/tmp/.cache',
  NEXT_TELEMETRY_DISABLED: '1',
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
    const child = spawn(NEXT_BIN, args, {
      cwd: APP_DIR,
      env: learnerEnv,
      uid: LEARNER_UID,
      gid: LEARNER_GID,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', logText);
    child.stderr.on('data', logText);
    child.on('error', (error) => resolve({ code: -1, error: String(error) }));
    child.on('exit', (code, signal) => resolve({ code: code ?? -1, signal }));
  });

const waitForServer = async () => {
  const deadline = performance.now() + START_TIMEOUT_MS;
  while (performance.now() < deadline) {
    try {
      await fetch(`${BASE_URL}/`, { redirect: 'manual' });
      return true;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  return false;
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
  const checks = JSON.parse(process.env.PROGINONE_CHECKS ?? '[]');
  const started = performance.now();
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
  const server = spawn(NEXT_BIN, ['start', '-p', String(PORT)], {
    cwd: APP_DIR,
    env: learnerEnv,
    uid: LEARNER_UID,
    gid: LEARNER_GID,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', logText);
  server.stderr.on('data', logText);
  const ready = await waitForServer();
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
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, CHECK_TIMEOUT_MS);
    try {
      const response = await fetch(`${BASE_URL}${check.path}`, {
        method: check.method ?? 'GET',
        ...(check.body === undefined
          ? {}
          : { body: check.body, headers: { 'content-type': 'application/json' } }),
        signal: controller.signal,
      });
      const text = await response.text();
      const headers = {};
      for (const [name, value] of response.headers) headers[name] = value;
      results.push({
        id: check.id,
        statusCode: response.status,
        headers,
        body: text.slice(0, BODY_MAX),
        truncated: text.length > BODY_MAX,
      });
    } catch (error) {
      results.push({ id: check.id, error: error instanceof Error ? error.message : String(error) });
    } finally {
      clearTimeout(timer);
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

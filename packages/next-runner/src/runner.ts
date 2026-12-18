import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import type {
  ConsoleEntry,
  Observation,
  RunError,
  RunPlan,
  RunResult,
  SerializedValue,
} from '@proginone/run-contract';

/**
 * Next.js server runner (Phase 3 spike). Runs a learner Next.js project in a local Docker
 * container with no network, fixed Next/React dependencies, resource limits and a read-only root
 * filesystem. The learner project is mounted read-only; only `.next` and a temporary directory
 * are writable.
 *
 * The container builds and starts the app, executes the plan's `http` steps against
 * 127.0.0.1, and returns their status/headers/body. The host wraps that report in the v1
 * `RunResult` shape (`http` observations), so grading can use the same contract.
 */

/** Bump the suffix whenever `runtime/` changes so existing hosts rebuild the image. */
export const DEFAULT_NEXT_IMAGE = 'proginone-next-runner:15.5.29-r2';
const RUNTIME_DIR = fileURLToPath(new URL('../runtime', import.meta.url));
const DEFAULT_TIMEOUT_MS = 180_000;
const MAX_CONSOLE_LINES = 200;
const MAX_LINE = 2_000;

export interface NextRunnerOptions {
  /** Docker image tag. Build it from `runtime/` when missing. */
  image?: string;
  /** Host-side timeout for build + start + checks. */
  timeoutMs?: number;
  /** Docker binary. Default `docker`. */
  docker?: string;
  /** Memory limit (Docker `--memory`). Default `1g`. */
  memory?: string;
  /** CPU limit (Docker `--cpus`). Default `1`. */
  cpus?: string;
}

export interface NextRunMetrics {
  image: string;
  imageSizeBytes: number;
  imageBuilt: boolean;
  imageBuildMs: number;
  buildMs: number;
  startMs: number;
  totalMs: number;
  peakMemoryBytes: number | null;
  containerStatus: string;
  hostDurationMs: number;
}

export interface NextRunOutcome {
  result: RunResult;
  metrics: NextRunMetrics;
  log: string;
}

interface HttpCheckResult {
  id: string;
  statusCode?: number;
  headers?: Record<string, string>;
  body?: string;
  truncated?: boolean;
  error?: string;
}

interface ContainerResult {
  status: 'ok' | 'build_error' | 'start_error' | 'runner_error';
  buildMs?: number;
  startMs?: number;
  totalMs?: number;
  peakMemoryBytes?: number | null;
  checks?: HttpCheckResult[];
  log?: string;
  error?: string;
}

interface CommandResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Runs a docker command and collects bounded output. */
function dockerCommand(
  docker: string,
  args: readonly string[],
  timeoutMs = 60_000,
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(docker, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const append = (target: 'out' | 'err', chunk: Buffer) => {
      const text = chunk.toString();
      if (target === 'out') stdout = (stdout + text).slice(-20_000);
      else stderr = (stderr + text).slice(-20_000);
    };
    child.stdout.on('data', (chunk: Buffer) => {
      append('out', chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      append('err', chunk);
    });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`docker ${args[0] ?? ''} 시간 초과`));
    }, timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, stdout, stderr });
    });
  });
}

export const consoleEntries = (log: string): { entries: ConsoleEntry[]; truncated: boolean } => {
  const lines = log.split(/\r?\n/).filter((line) => line.length > 0);
  const entries: ConsoleEntry[] = lines.slice(0, MAX_CONSOLE_LINES).map((line, index) => ({
    seq: index + 1,
    level: /error|failed|failed to compile/i.test(line) ? 'error' : 'info',
    args: [{ t: 'string', v: line.slice(0, MAX_LINE) }] satisfies SerializedValue[],
    at: 0,
  }));
  return { entries, truncated: lines.length > MAX_CONSOLE_LINES || log.length > 50_000 };
};

export const httpObservations = (
  plan: RunPlan,
  checks: readonly HttpCheckResult[],
): Observation[] => {
  const byId = new Map(checks.map((check) => [check.id, check] as const));
  const observations: Observation[] = [];
  for (const step of plan.checks.steps) {
    if (step.op !== 'http') continue;
    const check = byId.get(step.id);
    if (check === undefined) {
      observations.push({
        op: 'http',
        id: step.id,
        status: 'error',
        statusCode: null,
        headers: {},
        body: '',
        truncated: false,
        error: { name: 'MissingCheckResult', message: 'HTTP 검사 결과가 없습니다.' },
      });
    } else if (check.error !== undefined) {
      observations.push({
        op: 'http',
        id: step.id,
        status: 'error',
        statusCode: null,
        headers: {},
        body: '',
        truncated: false,
        error: { name: 'HttpRequestError', message: check.error.slice(0, 10_000) },
      });
    } else {
      observations.push({
        op: 'http',
        id: step.id,
        status: 'ok',
        statusCode: check.statusCode ?? null,
        headers: check.headers ?? {},
        body: check.body ?? '',
        truncated: check.truncated ?? false,
      });
    }
  }
  return observations;
};

const parseReport = (stdout: string, marker: string): ContainerResult | null => {
  const at = stdout.lastIndexOf(marker);
  if (at < 0) return null;
  const line = stdout.slice(at + marker.length).split(/\r?\n/, 1)[0] ?? '';
  try {
    return JSON.parse(line) as ContainerResult;
  } catch {
    return null;
  }
};

const errorOf = (name: string, message: string): RunError => ({
  phase: 'runtime',
  name,
  message: message.slice(0, 10_000),
});

export class NextRunner {
  private readonly docker: string;
  private readonly image: string;
  private readonly timeoutMs: number;
  private readonly memory: string;
  private readonly cpus: string;
  private imageState: Promise<{ size: number; built: boolean; buildMs: number }> | null = null;
  /** Serializes container runs for this runner (grading and preview share one instance). */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(options: NextRunnerOptions = {}) {
    this.docker = options.docker ?? 'docker';
    this.image = options.image ?? DEFAULT_NEXT_IMAGE;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.memory = options.memory ?? '1g';
    this.cpus = options.cpus ?? '1';
  }

  /** Builds the fixed Next/React image when it is missing and returns its size. */
  ensureImage(): Promise<{ size: number; built: boolean; buildMs: number }> {
    this.imageState ??= this.checkOrBuildImage().catch((error: unknown) => {
      this.imageState = null;
      throw error;
    });
    return this.imageState;
  }

  private async checkOrBuildImage(): Promise<{ size: number; built: boolean; buildMs: number }> {
    const inspect = await dockerCommand(this.docker, [
      'image',
      'inspect',
      '--format',
      '{{.Size}}',
      this.image,
    ]);
    if (inspect.code === 0) {
      return { size: Number(inspect.stdout.trim()) || 0, built: false, buildMs: 0 };
    }
    const started = performance.now();
    const build = await dockerCommand(
      this.docker,
      ['build', '-t', this.image, RUNTIME_DIR],
      600_000,
    );
    if (build.code !== 0) {
      throw new Error(`Next 러너 이미지를 만들지 못했습니다: ${build.stderr || build.stdout}`);
    }
    const builtInspect = await dockerCommand(this.docker, [
      'image',
      'inspect',
      '--format',
      '{{.Size}}',
      this.image,
    ]);
    return {
      size: Number(builtInspect.stdout.trim()) || 0,
      built: true,
      buildMs: Math.round(performance.now() - started),
    };
  }

  /** CodeRunner entry point: the wrapped v1 result. */
  async run(plan: RunPlan, signal?: AbortSignal): Promise<RunResult> {
    return (await this.runWithMetrics(plan, signal)).result;
  }

  /** `CodeRunner.runPlan` alias (server-kit's per-type server run source). */
  runPlan(plan: RunPlan): Promise<RunResult> {
    return this.run(plan);
  }

  /** Runs a plan and returns the result plus Phase 3 measurements. */
  runWithMetrics(plan: RunPlan, signal?: AbortSignal): Promise<NextRunOutcome> {
    const task = this.queue.then(() => {
      if (signal?.aborted) {
        const error = new Error('Next.js 실행이 취소되었습니다.');
        error.name = 'AbortError';
        throw error;
      }
      return this.execute(plan, signal);
    });
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async execute(plan: RunPlan, signal?: AbortSignal): Promise<NextRunOutcome> {
    if (plan.mode !== 'next') throw new Error('NextRunner는 mode: next 계획만 실행합니다.');
    const image = await this.ensureImage();
    if (signal?.aborted) {
      const error = new Error('Next.js 실행이 취소되었습니다.');
      error.name = 'AbortError';
      throw error;
    }
    const root = await mkdtemp(join(tmpdir(), 'proginone-next-'));
    const srcDir = join(root, 'src');
    await mkdir(srcDir, { recursive: true });

    const checks = plan.checks.steps
      .filter((step) => step.op === 'http')
      .map((step) => ({
        id: step.id,
        path: step.path,
        method: step.method,
        ...(step.body === undefined ? {} : { body: step.body }),
      }));
    const checksPath = join(root, 'checks.json');

    try {
      for (const file of plan.files) {
        if (!file.path.startsWith('src/') || file.path.split('/').includes('..')) {
          throw new Error(`Next 프로젝트 파일은 src/ 아래여야 합니다: ${file.path}`);
        }
        const target = join(root, file.path);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, file.content, 'utf8');
      }
      await writeFile(checksPath, JSON.stringify(checks), 'utf8');
      // The runner writes one marker-prefixed result line to stdout. Learner code runs as the
      // unprivileged `node` user and never learns this random marker, so it cannot forge a line.
      const marker = `__PROGINONE_RESULT_${randomUUID()}__`;
      const name = `proginone-next-${randomUUID().slice(0, 12)}`;
      const started = performance.now();
      const args = [
        'run',
        '--rm',
        '--init',
        '--name',
        name,
        '--network',
        'none',
        '--memory',
        this.memory,
        '--cpus',
        this.cpus,
        '--pids-limit',
        '256',
        '--cap-drop',
        'ALL',
        // Only enough to run the learner's build/server as uid 1000; the runner stays root.
        '--cap-add',
        'SETUID',
        '--cap-add',
        'SETGID',
        // Stops the learner's server process (different uid) after the checks.
        '--cap-add',
        'KILL',
        '--security-opt',
        'no-new-privileges',
        '--read-only',
        '--tmpfs',
        '/tmp:rw,size=64m,mode=1777',
        '--tmpfs',
        '/app/.next:rw,size=256m,mode=1777',
        '-v',
        `${srcDir}:/app/src:ro`,
        '-v',
        `${checksPath}:/app/checks.json:ro`,
        '-e',
        'NEXT_TELEMETRY_DISABLED=1',
        '-e',
        `PROGINONE_MAX_DURATION_MS=${plan.limits?.maxDurationMs ?? this.timeoutMs}`,
        '-e',
        `PROGINONE_RESULT_MARKER=${marker}`,
        this.image,
      ];

      const container = await this.runContainer(args, name, signal);
      const hostDurationMs = Math.round(performance.now() - started);
      const report = parseReport(container.stdout, marker);
      const log = report?.log ?? container.stderr;
      const console = consoleEntries(log);
      const status: RunResult['status'] = container.aborted
        ? 'aborted'
        : report === null
          ? container.timedOut
            ? 'timeout'
            : 'crashed'
          : report.status === 'ok'
            ? 'completed'
            : report.status === 'runner_error'
              ? 'crashed'
              : 'error';
      const errors: RunError[] =
        container.aborted || report === null
          ? container.aborted
            ? []
            : [
                errorOf(
                  container.timedOut ? 'NextTimeout' : 'NextContainerError',
                  container.timedOut
                    ? `${this.timeoutMs}ms 안에 Next.js 실행이 끝나지 않았습니다.`
                    : container.stderr || 'Next.js 컨테이너가 결과를 만들지 못했습니다.',
                ),
              ]
          : report.status === 'build_error' || report.status === 'start_error'
            ? [
                errorOf(
                  report.status === 'build_error' ? 'NextBuildError' : 'NextStartError',
                  report.error ?? log.split(/\r?\n/).filter(Boolean).at(-1) ?? 'Next.js 실행 실패',
                ),
              ]
            : report.status === 'runner_error'
              ? [errorOf('NextRunnerError', report.error ?? 'Next 러너 오류')]
              : [];

      const runId = randomUUID();
      const result: RunResult = {
        v: 1,
        type: 'result',
        runId,
        status,
        durationMs: hostDurationMs,
        console: console.entries,
        consoleTruncated: console.truncated,
        droppedConsoleEntries: 0,
        errors,
        observations: httpObservations(plan, report?.checks ?? []),
        pendingAtEnd: { timers: 0, intervals: 0 },
      };

      return {
        result,
        metrics: {
          image: this.image,
          imageSizeBytes: image.size,
          imageBuilt: image.built,
          imageBuildMs: image.buildMs,
          buildMs: report?.buildMs ?? 0,
          startMs: report?.startMs ?? 0,
          totalMs: report?.totalMs ?? 0,
          peakMemoryBytes: report?.peakMemoryBytes ?? null,
          containerStatus: container.aborted ? 'aborted' : (report?.status ?? 'missing'),
          hostDurationMs,
        },
        log,
      };
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }

  private runContainer(
    args: string[],
    name: string,
    signal?: AbortSignal,
  ): Promise<{ timedOut: boolean; aborted: boolean; stdout: string; stderr: string }> {
    return new Promise((resolve) => {
      const child = spawn(this.docker, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (chunk: Buffer) => {
        // The result line carries up to 50 HTTP bodies (500k each, JSON-escaped).
        stdout = (stdout + chunk.toString()).slice(-64_000_000);
      });
      child.stderr.on('data', (chunk: Buffer) => {
        stderr = (stderr + chunk.toString()).slice(-20_000);
      });
      let timedOut = false;
      let aborted = false;
      let settled = false;
      let hardTimer: NodeJS.Timeout | undefined;
      const finish = (value: { timedOut: boolean; stdout: string; stderr: string }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (hardTimer) clearTimeout(hardTimer);
        signal?.removeEventListener('abort', onAbort);
        resolve({ ...value, aborted });
      };
      const forceStop = () => {
        spawn(this.docker, ['kill', name], { stdio: 'ignore' });
        hardTimer ??= setTimeout(() => {
          child.kill('SIGKILL');
          finish({ timedOut, stdout, stderr });
        }, 5_000);
      };
      const onAbort = () => {
        if (aborted || settled) return;
        aborted = true;
        forceStop();
      };
      const timer = setTimeout(() => {
        timedOut = true;
        forceStop();
      }, this.timeoutMs);
      if (signal?.aborted) onAbort();
      else signal?.addEventListener('abort', onAbort, { once: true });
      child.on('error', (error) => {
        finish({ timedOut: false, stdout, stderr: String(error) });
      });
      child.on('exit', () => {
        finish({ timedOut, stdout, stderr });
      });
    });
  }
}

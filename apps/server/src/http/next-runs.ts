import { randomUUID } from 'node:crypto';
import type { RunPlan, RunResult } from '@proginone/run-contract';
import { apiError, type ErrorCode } from '@proginone/shared';
import { Hono } from 'hono';
import { z } from 'zod';

/**
 * Async Next.js runs (Phase 3): `next build` takes seconds, so an app extension starts a job,
 * returns an id, and reports the result through a second request. The route is app-owned until the
 * core contract gains a problem-type-level run source (see D-015). It is protected by the app's
 * token middleware like the other `/api/v1` routes.
 */

export interface NextRunnerLike {
  run(plan: RunPlan, signal?: AbortSignal): Promise<RunResult>;
}

const fileSchema = z.object({
  path: z.string().min(1).max(64),
  content: z.string().max(200_000),
});

const checkSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9._:#-]{0,159}$/i),
  path: z.string().max(1_000).startsWith('/'),
  method: z.enum(['GET', 'POST']).default('GET'),
  body: z.string().max(100_000).optional(),
});

const requestSchema = z.object({
  files: z.array(fileSchema).min(1).max(20),
  checks: z.array(checkSchema).min(1).max(50),
});
type NextRunRequest = z.infer<typeof requestSchema>;

const languageOf = (path: string): RunPlan['files'][number]['language'] => {
  if (/\.jsx$/i.test(path)) return 'jsx';
  if (/\.tsx$/i.test(path)) throw new Error('Next.js 문제는 .tsx 파일을 지원하지 않습니다.');
  if (/\.(m?js)$/i.test(path)) return 'js';
  if (/\.css$/i.test(path)) return 'css';
  if (/\.json$/i.test(path)) return 'json';
  throw new Error(`지원하지 않는 파일 형식입니다: ${path}`);
};

const toPlan = (request: NextRunRequest): RunPlan => {
  const files = request.files.map((file) => {
    if (!file.path.startsWith('src/') || file.path.split('/').includes('..')) {
      throw new Error(`파일 경로는 src/ 아래여야 합니다: ${file.path}`);
    }
    return { path: file.path, language: languageOf(file.path), content: file.content };
  });
  const entry =
    files.find((file) => /^src\/app\/(?:.+\/)?page\.(jsx|js)$/i.test(file.path))?.path ??
    files[0]?.path;
  if (entry === undefined) throw new Error('파일이 없습니다.');
  return {
    v: 1,
    mode: 'next',
    purpose: 'verification',
    files,
    entry,
    timers: 'real',
    checks: {
      v: 1,
      expose: [],
      steps: request.checks.map((check) => ({
        op: 'http',
        id: check.id,
        path: check.path,
        method: check.method,
        ...(check.body === undefined ? {} : { body: check.body }),
      })),
    },
  };
};

interface Job {
  status: 'running' | 'done' | 'error' | 'cancelled';
  result?: RunResult;
  error?: string;
  startedAt: number;
  controller?: AbortController;
}

const JOB_TTL_MS = 5 * 60_000;
const MAX_BODY_BYTES = 2_000_000;
const errorBody = (code: ErrorCode, message: string, retryable = false) =>
  apiError(code, message, { retryable });
const RUNNER_ERROR = 'Next.js 앱을 실행하지 못했습니다. Docker가 실행 중인지 확인해 주세요.';

export function nextRunRoutes(runner: NextRunnerLike) {
  const app = new Hono();
  const jobs = new Map<string, Job>();
  let running = false;

  app.post('/', async (c) => {
    if (running)
      return c.json(
        errorBody('EXERCISE_NOT_RUNNABLE', '다른 Next.js 실행이 진행 중입니다.', true),
        429,
      );
    // Claim the single slot before the first await so concurrent POSTs cannot both pass.
    running = true;
    const release = () => {
      running = false;
    };
    const declared = Number(c.req.header('content-length') ?? 0);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      release();
      return c.json(errorBody('VALIDATION_FAILED', '요청 본문이 너무 큽니다.'), 400);
    }
    let request: NextRunRequest;
    let plan: RunPlan;
    try {
      request = requestSchema.parse(await c.req.json());
      plan = toPlan(request);
    } catch (error) {
      release();
      return c.json(
        errorBody(
          'VALIDATION_FAILED',
          error instanceof Error ? error.message : '잘못된 요청입니다.',
        ),
        400,
      );
    }

    const id = randomUUID();
    const controller = new AbortController();
    const job: Job = { status: 'running', startedAt: Date.now(), controller };
    jobs.set(id, job);
    let started: Promise<RunResult>;
    try {
      started = runner.run(plan, controller.signal);
    } catch {
      release();
      jobs.delete(id);
      return c.json(errorBody('INTERNAL', RUNNER_ERROR), 503);
    }
    void started
      .then((result) => {
        if (job.status === 'running') {
          job.status = 'done';
          job.result = result;
        }
      })
      .catch(() => {
        if (job.status === 'running') {
          job.status = 'error';
          job.error = RUNNER_ERROR;
        }
      })
      .finally(() => {
        release();
        setTimeout(() => {
          jobs.delete(id);
        }, JOB_TTL_MS).unref();
      });
    return c.json({ id, status: 'running' }, 202);
  });

  app.get('/:id', (c) => {
    const job = jobs.get(c.req.param('id'));
    if (!job)
      return c.json(
        errorBody('NOT_FOUND', 'Next.js 실행을 찾을 수 없습니다. 다시 실행해 주세요.'),
        404,
      );
    return c.json({
      status: job.status,
      ...(job.result === undefined ? {} : { result: job.result }),
      ...(job.error === undefined ? {} : { error: job.error }),
    });
  });

  app.delete('/:id', (c) => {
    const id = c.req.param('id');
    const job = jobs.get(id);
    if (!job)
      return c.json(
        errorBody('NOT_FOUND', 'Next.js 실행을 찾을 수 없습니다. 다시 실행해 주세요.'),
        404,
      );
    if (job.status === 'running') {
      job.status = 'cancelled';
      job.controller?.abort();
    }
    return c.json({ id, status: job.status });
  });

  return app;
}

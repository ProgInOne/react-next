import { randomUUID } from 'node:crypto';
import type { RunPlan, RunResult } from '@proginone/run-contract';
import { Hono } from 'hono';
import { z } from 'zod';

/**
 * Async Next.js runs (Phase 3): `next build` takes seconds, so an app extension starts a job,
 * returns an id, and reports the result through a second request. The route is app-owned until the
 * core contract gains a problem-type-level run source (see D-015). It is protected by the app's
 * token middleware like the other `/api/v1` routes.
 */

export interface NextRunnerLike {
  run(plan: RunPlan): Promise<RunResult>;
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
  if (/\.tsx$/i.test(path)) return 'tsx';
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
    files.find((file) => /^src\/app\/(?:.+\/)?page\.(jsx|tsx)$/i.test(file.path))?.path ??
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
  status: 'running' | 'done' | 'error';
  result?: RunResult;
  error?: string;
  startedAt: number;
}

const JOB_TTL_MS = 5 * 60_000;
const errorBody = (code: string, message: string) => ({
  error: { code, message, retryable: false },
});

export function nextRunRoutes(runner: NextRunnerLike) {
  const app = new Hono();
  const jobs = new Map<string, Job>();
  let running = false;

  app.post('/', async (c) => {
    if (running)
      return c.json(errorBody('NEXT_RUN_BUSY', '다른 Next.js 실행이 진행 중입니다.'), 429);
    let request: NextRunRequest;
    try {
      request = requestSchema.parse(await c.req.json());
    } catch (error) {
      return c.json(
        errorBody('INVALID_REQUEST', error instanceof Error ? error.message : '잘못된 요청입니다.'),
        400,
      );
    }
    let plan: RunPlan;
    try {
      plan = toPlan(request);
    } catch (error) {
      return c.json(
        errorBody('INVALID_REQUEST', error instanceof Error ? error.message : '잘못된 요청입니다.'),
        400,
      );
    }

    const id = randomUUID();
    const job: Job = { status: 'running', startedAt: Date.now() };
    jobs.set(id, job);
    running = true;
    void runner
      .run(plan)
      .then((result) => {
        job.status = 'done';
        job.result = result;
      })
      .catch((error: unknown) => {
        job.status = 'error';
        job.error = error instanceof Error ? error.message : String(error);
      })
      .finally(() => {
        running = false;
        setTimeout(() => {
          jobs.delete(id);
        }, JOB_TTL_MS).unref();
      });
    return c.json({ id, status: 'running' }, 202);
  });

  app.get('/:id', (c) => {
    const job = jobs.get(c.req.param('id'));
    if (!job) return c.json(errorBody('NOT_FOUND', 'Next.js 실행을 찾을 수 없습니다.'), 404);
    return c.json({
      status: job.status,
      ...(job.result === undefined ? {} : { result: job.result }),
      ...(job.error === undefined ? {} : { error: job.error }),
    });
  });

  return app;
}

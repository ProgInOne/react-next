import type { RunPlan, RunResult } from '@proginone/run-contract';
import { describe, expect, it } from 'vitest';
import { nextRunRoutes } from './next-runs.ts';

const result: RunResult = {
  v: 1,
  type: 'result',
  runId: 'run-1',
  status: 'completed',
  durationMs: 10,
  console: [],
  consoleTruncated: false,
  droppedConsoleEntries: 0,
  errors: [],
  observations: [
    {
      op: 'http',
      id: 'home',
      status: 'ok',
      statusCode: 200,
      headers: { 'content-type': 'text/html' },
      body: 'ok',
      truncated: false,
    },
  ],
  pendingAtEnd: { timers: 0, intervals: 0 },
};

const body = {
  files: [{ path: 'src/app/page.jsx', content: 'export default () => null;' }],
  checks: [{ id: 'home', path: '/', method: 'GET' }],
};

const request = (app: ReturnType<typeof nextRunRoutes>, path: string, init?: RequestInit) => {
  const headers = new Headers(init?.headers);
  headers.set('content-type', 'application/json');
  return app.request(`http://127.0.0.1${path}`, { ...init, headers });
};

const waitForJob = async (app: ReturnType<typeof nextRunRoutes>, id: string) => {
  for (let i = 0; i < 20; i++) {
    const res = await request(app, `/${id}`);
    const json = (await res.json()) as { status: string; result?: RunResult };
    if (json.status !== 'running') return json;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('job did not finish');
};

describe('next run routes', () => {
  it('starts a job and returns its result', async () => {
    let seen: RunPlan | undefined;
    const app = nextRunRoutes({
      run: (plan) => {
        seen = plan;
        return Promise.resolve(result);
      },
    });
    const started = await request(app, '/', { method: 'POST', body: JSON.stringify(body) });
    expect(started.status).toBe(202);
    const { id } = (await started.json()) as { id: string };
    const done = await waitForJob(app, id);
    expect(done).toMatchObject({ status: 'done', result });
    expect(seen).toMatchObject({ mode: 'next', entry: 'src/app/page.jsx' });
  });

  it('rejects a second run while one is active', async () => {
    const app = nextRunRoutes({
      run: () =>
        new Promise<RunResult>((resolve) => {
          setTimeout(() => {
            resolve(result);
          }, 50);
        }),
    });
    expect((await request(app, '/', { method: 'POST', body: JSON.stringify(body) })).status).toBe(
      202,
    );
    const busy = await request(app, '/', { method: 'POST', body: JSON.stringify(body) });
    expect(busy.status).toBe(429);
  });

  it('lets only one of two concurrent requests start a job', async () => {
    const app = nextRunRoutes({
      run: () =>
        new Promise<RunResult>((resolve) => {
          setTimeout(() => {
            resolve(result);
          }, 50);
        }),
    });
    const [a, b] = await Promise.all([
      request(app, '/', { method: 'POST', body: JSON.stringify(body) }),
      request(app, '/', { method: 'POST', body: JSON.stringify(body) }),
    ]);
    expect([a.status, b.status].sort()).toEqual([202, 429]);
  });

  it('cancels a running job and frees the single slot', async () => {
    let aborted = false;
    const app = nextRunRoutes({
      run: (_plan, signal) =>
        new Promise<RunResult>((resolve, reject) => {
          signal?.addEventListener('abort', () => {
            aborted = true;
            reject(new Error('aborted'));
          });
          setTimeout(() => {
            resolve(result);
          }, 200);
        }),
    });
    const started = await request(app, '/', { method: 'POST', body: JSON.stringify(body) });
    const { id } = (await started.json()) as { id: string };
    const cancelled = await request(app, `/${id}`, { method: 'DELETE' });
    expect(cancelled.status).toBe(200);
    expect(await cancelled.json()).toMatchObject({ id, status: 'cancelled' });
    expect(aborted).toBe(true);
    const after = await waitForJob(app, id);
    expect(after.status).toBe('cancelled');
    await new Promise((resolve) => setTimeout(resolve, 20));
    const next = await request(app, '/', { method: 'POST', body: JSON.stringify(body) });
    expect(next.status).toBe(202);
  });

  it('rejects files outside src/', async () => {
    const app = nextRunRoutes({ run: () => Promise.resolve(result) });
    const res = await request(app, '/', {
      method: 'POST',
      body: JSON.stringify({ ...body, files: [{ path: 'app/page.jsx', content: 'x' }] }),
    });
    expect(res.status).toBe(400);
  });
});

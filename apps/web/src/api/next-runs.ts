import { runResultSchema, type RunResult } from '@proginone/run-contract';
import { api } from '@proginone/web-kit/api/client';
import { z } from 'zod';

/** `POST /next-runs` body: the learner files and the HTTP requests to check. */
export interface NextRunFile {
  path: string;
  content: string;
}

export interface NextRunCheck {
  id: string;
  path: string;
  method: 'GET' | 'POST';
  body?: string;
}

const startSchema = z.object({ id: z.string(), status: z.literal('running') });

const statusSchema = z.object({
  status: z.enum(['running', 'done', 'error']),
  result: runResultSchema.optional(),
  error: z.string().optional(),
});

const POLL_MS = 1_000;
const MAX_WAIT_MS = 5 * 60_000;

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', abort, { once: true });
  });

/**
 * Starts a Next.js run and waits for its result. The app route runs one job at a time and keeps
 * the result for five minutes; polling stops at the same limit. The app's token middleware
 * protects the route like the rest of `/api/v1`.
 */
export async function runNextApp(
  files: readonly NextRunFile[],
  checks: readonly NextRunCheck[],
  signal?: AbortSignal,
): Promise<RunResult> {
  const started = await api('/next-runs', {
    method: 'POST',
    body: { files: [...files], checks: [...checks] },
    schema: startSchema,
    ...(signal ? { signal } : {}),
  });
  const deadline = Date.now() + MAX_WAIT_MS;
  while (Date.now() < deadline) {
    await sleep(POLL_MS, signal);
    const job = await api(`/next-runs/${encodeURIComponent(started.id)}`, {
      schema: statusSchema,
      ...(signal ? { signal } : {}),
    });
    if (job.status === 'done' && job.result) return job.result;
    if (job.status === 'error') throw new Error(job.error ?? 'Next.js 실행이 실패했습니다.');
  }
  throw new Error('Next.js 실행 결과를 기다리다 시간이 초과되었습니다.');
}

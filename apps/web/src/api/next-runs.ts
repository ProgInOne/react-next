import { runResultSchema, type RunResult } from '@proginone/run-contract';
import { api, ApiRequestError } from '@proginone/web-kit/api/client';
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
  status: z.enum(['running', 'done', 'error', 'cancelled']),
  result: runResultSchema.optional(),
  error: z.string().optional(),
});

const cancelSchema = z.object({ id: z.string(), status: z.string() });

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
  const cancel = async () => {
    try {
      await api(`/next-runs/${encodeURIComponent(started.id)}`, {
        method: 'DELETE',
        schema: cancelSchema,
      });
    } catch {
      // The job may already be gone; the caller still stops waiting.
    }
  };
  try {
    const deadline = Date.now() + MAX_WAIT_MS;
    let pollErrors = 0;
    while (Date.now() < deadline) {
      await sleep(POLL_MS, signal);
      let job: z.infer<typeof statusSchema>;
      try {
        job = await api(`/next-runs/${encodeURIComponent(started.id)}`, {
          schema: statusSchema,
          ...(signal ? { signal } : {}),
        });
        pollErrors = 0;
      } catch (error) {
        // Keep the job id across brief network blips; 404/other API errors are terminal.
        if (
          error instanceof ApiRequestError &&
          (error.code === 'NETWORK' || error.retryable) &&
          pollErrors < 3
        ) {
          pollErrors += 1;
          continue;
        }
        throw error;
      }
      if (job.status === 'done') {
        if (job.result) return job.result;
        throw new ApiRequestError(
          'BAD_RESPONSE',
          '실행 결과가 비어 있어요. 다시 실행해 주세요.',
          200,
          false,
        );
      }
      if (job.status === 'cancelled') {
        throw new ApiRequestError('EXERCISE_NOT_RUNNABLE', '실행이 취소되었어요.', 409, false);
      }
      if (job.status === 'error') {
        throw new ApiRequestError(
          'EXERCISE_NOT_RUNNABLE',
          job.error ?? 'Next.js 실행이 실패했습니다.',
          503,
          true,
        );
      }
    }
    throw new ApiRequestError(
      'EXERCISE_NOT_RUNNABLE',
      'Next.js 실행 결과를 기다리다 시간이 초과되었습니다. 다시 실행해 주세요.',
      0,
      true,
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      await cancel();
    }
    throw error;
  }
}

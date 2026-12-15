import type { WebTaskPublicSpec } from '@proginone/exercise-kit';
import type { RenderableExercise } from '@proginone/exercise-kit-ui';
import type { RunResult } from '@proginone/run-contract';
import type { NextRunCheck } from '../../api/next-runs.ts';

/** A `web_task` whose project is built and started on the server (`focus: 'next'`). */
export function isNextWebTask(
  exercise: RenderableExercise,
): exercise is Extract<RenderableExercise, { typeId: 'web_task' }> {
  return exercise.typeId === 'web_task' && exercise.spec.focus === 'next';
}

/** HTTP checks a learner may see; the route needs at least one request to start the app. */
export function previewChecks(spec: WebTaskPublicSpec): NextRunCheck[] {
  const checks = spec.checks.flatMap((check): NextRunCheck[] => {
    if (check.kind !== 'http' || !check.visible) return [];
    const { path, method, body } = check as { path?: unknown; method?: unknown; body?: unknown };
    if (typeof path !== 'string' || !path.startsWith('/')) return [];
    return [
      {
        id: check.id,
        path,
        method: method === 'POST' ? 'POST' : 'GET',
        ...(typeof body === 'string' ? { body } : {}),
      },
    ];
  });
  return checks.length > 0 ? checks : [{ id: 'next-root', path: '/', method: 'GET' }];
}

/** Status text for a Next.js run (the browser sandbox wording does not fit). */
export function nextStatusMessage(run: RunResult): string | null {
  switch (run.status) {
    case 'completed':
      return null;
    case 'timeout':
      return 'Next.js 앱이 제한 시간 안에 준비되지 않았어요. 빌드 오류나 멈춘 요청을 확인해 보세요.';
    case 'error':
      return run.errors[0]?.message ?? 'Next.js 앱을 실행하는 중 문제가 생겼어요.';
    case 'crashed':
      return 'Next.js 실행 환경에 문제가 생겼어요. Docker 상태를 확인한 뒤 다시 실행해 주세요.';
    default:
      return 'Next.js 실행을 마치지 못했어요. 다시 실행해 보세요.';
  }
}

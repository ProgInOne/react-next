import type { WebTaskPublicSpec } from '@proginone/exercise-kit';
import type { RenderableExercise } from '@proginone/exercise-kit-ui';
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

import type { AppExtensions } from '@proginone/server-kit/app';
import { RUNNER_SHELL_HOSTS } from '../config/app.ts';
import { runnerRoutes } from './runner.ts';

/**
 * This app's additions to the common app: the runner shell page at `/sandbox` and the runner
 * shell hosts (`<id>.localhost`, `/sandbox/` only). Phase 0 has no app-only API routes yet.
 */
export function reactNextExtensions(): AppExtensions {
  return {
    rootRoutes: (app) => {
      app.route('/sandbox', runnerRoutes());
    },
    extraHosts: RUNNER_SHELL_HOSTS,
  };
}

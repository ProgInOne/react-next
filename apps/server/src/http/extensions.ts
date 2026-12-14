import type { AppExtensions } from '@proginone/server-kit/app';
import { RUNNER_SHELL_HOSTS } from '../config/app.ts';
import { nextRunRoutes, type NextRunnerLike } from './next-runs.ts';
import { runnerRoutes } from './runner.ts';

export interface ReactNextExtensionsOptions {
  /** Phase 3 Next.js container runner. Omitted in tests that do not need Docker. */
  nextRunner?: NextRunnerLike;
}

/**
 * This app's additions to the common app: the runner shell page at `/sandbox`, the runner shell
 * hosts (`<id>.localhost`, `/sandbox/` only), and the async Next.js run route (Phase 3).
 */
export function reactNextExtensions(options: ReactNextExtensionsOptions = {}): AppExtensions {
  return {
    apiRoutes: (api) => {
      if (options.nextRunner) api.route('/next-runs', nextRunRoutes(options.nextRunner));
    },
    rootRoutes: (app) => {
      app.route('/sandbox', runnerRoutes());
    },
    extraHosts: RUNNER_SHELL_HOSTS,
  };
}

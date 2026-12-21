import type { UserDb } from '@proginone/learner-store/connection';
import type { AppExtensions } from '@proginone/server-kit/app';
import type { ContentAccess } from '@proginone/server-kit/content/access';
import { RUNNER_SHELL_HOSTS } from '../config/app.ts';
import { generatedRunPlanRoutes } from './generated-run-plan.ts';
import { nextRunRoutes, type NextRunnerLike } from './next-runs.ts';
import { runnerRoutes } from './runner.ts';

export interface ReactNextExtensionsOptions {
  /** Phase 3 Next.js container runner. Omitted in tests that do not need Docker. */
  nextRunner?: NextRunnerLike;
  /** AI-generated mock exam candidate verification plans (D-104). */
  generated?: { content: ContentAccess; userDb: UserDb };
}

/**
 * This app's additions to the common app: the runner shell page at `/sandbox`, the runner shell
 * hosts (`<id>.localhost`, `/sandbox/` only), the async Next.js run route (Phase 3), and the
 * generated candidate verification run plans for AI mock exams (D-104).
 */
export function reactNextExtensions(options: ReactNextExtensionsOptions = {}): AppExtensions {
  return {
    apiRoutes: (api) => {
      if (options.nextRunner) api.route('/next-runs', nextRunRoutes(options.nextRunner));
      if (options.generated) {
        api.route(
          '/generated-exercises',
          generatedRunPlanRoutes(options.generated.content, options.generated.userDb),
        );
      }
    },
    rootRoutes: (app) => {
      app.route('/sandbox', runnerRoutes());
    },
    extraHosts: RUNNER_SHELL_HOSTS,
  };
}

import { loadConfig, type LoadOptions, type NoExtension } from '@proginone/server-kit/config';
import type { Config } from '@proginone/server-kit/config/schema';
import type { AppIdentity } from '@proginone/server-kit/identity';
import type { ExtraHost } from '@proginone/server-kit/http/security';

/**
 * The React·Next.js app (D-001): production data folder `ProgInOne React Next` (macOS
 * `~/Library/Application Support/ProgInOne React Next`), port 4320 and web dev port 5175.
 * The JavaScript app uses `ProgInOne`, 4310 and 5173; the Go app uses `ProgInOne Go`, 4311
 * and 5174, so all three run side by side.
 */
export const REACT_NEXT_APP: AppIdentity = {
  displayName: 'ProgInOne React Next',
  dataFolderName: 'ProgInOne React Next',
  defaultPort: 4320,
  webDevPort: 5175,
};

/**
 * Runner shells are served from `<shellId>.localhost:<port>` and may reach only `/sandbox/`
 * (D-018). Passed to the shared `security` middleware.
 */
export const RUNNER_SHELL_HOSTS: readonly ExtraHost[] = [
  { pattern: /^[a-z0-9]{1,32}\.localhost$/, pathPrefix: '/sandbox/' },
];

export type { Config };

/** Loads the React·Next.js app's configuration (environment > `<dataDir>/config.json` > defaults). */
export function loadReactNextConfig(
  options: Omit<LoadOptions<NoExtension>, 'extend'> = {},
): Config {
  return loadConfig(REACT_NEXT_APP, options);
}

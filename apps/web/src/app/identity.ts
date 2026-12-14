import type { WebAppIdentity } from '@proginone/web-kit/shell/identity';

/**
 * This app's name for web-kit (D-001): the document title ("… · ProgInOne React Next") and
 * messages. The same value as the server's `REACT_NEXT_APP.displayName`
 * (apps/server/src/config/app.ts).
 */
export const REACT_NEXT_WEB_APP: WebAppIdentity = { displayName: 'ProgInOne React Next' };

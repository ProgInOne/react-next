import { runnerAsset, runnerHtml, RUNNER_PATH, SHELL_HEADERS } from '@proginone/runner/shell-build';
import { Hono } from 'hono';
import type { AppEnv } from '@proginone/server-kit/http/errors';

/**
 * Runner shell and assets (D-018, Phase 1).
 *
 * Serves `/sandbox/runner.html` with the shell CSP in every mode: the shell is loaded from the
 * server even in development, where Vite serves the app. The security middleware already limits
 * `<shellId>.localhost` hosts to `/sandbox/*`.
 *
 * Phase 1 adds `/sandbox/esbuild.wasm` and the fixed React ES modules. The shell is a sandboxed
 * opaque origin, so these responses allow CORS; they are local files, not a CDN.
 */
export function runnerRoutes() {
  const app = new Hono<AppEnv>();
  app.get('/runner.html', async (c) => {
    const html = await runnerHtml();
    for (const [name, value] of Object.entries(SHELL_HEADERS)) c.header(name, value);
    return c.html(html);
  });
  app.get('/:asset', async (c) => {
    const asset = await runnerAsset(c.req.param('asset'));
    if (!asset) return c.notFound();
    const body =
      typeof asset.body === 'string'
        ? asset.body
        : (asset.body.buffer.slice(
            asset.body.byteOffset,
            asset.body.byteOffset + asset.body.byteLength,
          ) as ArrayBuffer);
    return c.newResponse(body, 200, {
      'Content-Type': asset.contentType,
      // Versioned query (`?v=…`) and fixed dependency versions: safe to cache across shells.
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
  });
  return app;
}

export { RUNNER_PATH };

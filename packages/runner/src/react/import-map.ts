/**
 * The import map for a React run. Assets come from the local app server, on a stable origin so the
 * browser can cache them across per-shell sites.
 */
export const REACT_ASSET_PREFIX = '/sandbox/';
export const REACT_RUNTIME_VERSION = '19.3.1';
export const ESBUILD_WASM_VERSION = '0.28.2';

/**
 * A stable origin for sandbox assets. Per-shell sites (`<id>.localhost`) have separate HTTP
 * caches, so their assets would be fetched again for every shell. `localhost` (and the same-site
 * fallback) is a shared, stable origin; the server accepts it.
 */
export function assetOrigin(location: {
  protocol: string;
  hostname: string;
  port: string;
  origin: string;
}) {
  if (location.hostname.endsWith('.localhost')) {
    return `${location.protocol}//localhost${location.port ? `:${location.port}` : ''}`;
  }
  return location.origin;
}

export function reactImportMap(origin: string): string {
  const at = (name: string) => `${origin}${REACT_ASSET_PREFIX}${name}?v=${REACT_RUNTIME_VERSION}`;
  return JSON.stringify({
    imports: {
      react: at('react.js'),
      'react-dom': at('react-dom.js'),
      'react-dom/client': at('react-dom-client.js'),
      'react/jsx-runtime': at('react-jsx-runtime.js'),
    },
  });
}

/** The esbuild-wasm URL for a stable asset origin. */
export function esbuildWasmUrl(origin: string): string {
  return `${origin}${REACT_ASSET_PREFIX}esbuild.wasm?v=${ESBUILD_WASM_VERSION}`;
}

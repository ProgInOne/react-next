/**
 * The import map for a React run. `origin` is the shell's own server origin
 * (e.g. `http://abc.localhost:4320`); the assets are served by the local app server.
 */
export const REACT_ASSET_PREFIX = '/sandbox/';

export function reactImportMap(origin: string): string {
  const at = (name: string) => `${origin}${REACT_ASSET_PREFIX}${name}`;
  return JSON.stringify({
    imports: {
      react: at('react.js'),
      'react-dom': at('react-dom.js'),
      'react-dom/client': at('react-dom-client.js'),
      'react/jsx-runtime': at('react-jsx-runtime.js'),
    },
  });
}

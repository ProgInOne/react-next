import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'esbuild';
import * as React from 'react';
import * as ReactDom from 'react-dom';
import * as ReactDomClient from 'react-dom/client';
import * as JsxRuntime from 'react/jsx-runtime';

/**
 * Node-only React assets for the sandbox (served by the app server and the content-cli's
 * verification server). The learner bundle leaves `react` and friends as external bare imports;
 * the document's import map resolves them to these fixed-version ES modules.
 *
 * The assets are built on first use and cached per process. React is bundled once in `react.js`;
 * the others keep `react` external so the import map supplies one copy.
 */

export { reactImportMap, REACT_ASSET_PREFIX } from './import-map.ts';

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const exportable = (keys: readonly string[]) =>
  keys.filter((k) => k !== 'default' && k !== 'module.exports' && IDENTIFIER.test(k));

const shimSource = (specifier: string, keys: readonly string[]): string => {
  const named = exportable(keys)
    .map((k) => `export const ${k} = M.${k};`)
    .join('\n');
  return `import * as M from '${specifier}';\nexport default M.default;\n${named}\n`;
};

/**
 * ReactDOM's CommonJS build calls `require('react')`. Marking `react` external leaves a
 * dynamic-require helper that throws in ESM. Instead, resolve `react` to this shim: its
 * `react-external` import becomes the import map's single `react` module, and the CJS code gets
 * the same React instance through static linking.
 */
const reactShimSource = (): string => {
  const named = exportable(Object.keys(React))
    .map((k) => `export const ${k} = R.${k};`)
    .join('\n');
  return `import * as R from 'react-external';\nexport default R.default;\n${named}\n`;
};

const reactShimPlugin: Plugin = {
  name: 'proginone-react-shim',
  setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: 'react-shim', namespace: 'pg-react' }));
    b.onResolve({ filter: /^react-external$/ }, () => ({ path: 'react', external: true }));
    b.onLoad({ filter: /^react-shim$/, namespace: 'pg-react' }, () => ({
      contents: reactShimSource(),
      loader: 'js',
    }));
  },
};

const manifest: Record<string, { specifier: string; keys: readonly string[]; shim: boolean }> = {
  'react.js': { specifier: 'react', keys: Object.keys(React), shim: false },
  'react-dom-client.js': {
    specifier: 'react-dom/client',
    keys: Object.keys(ReactDomClient),
    shim: true,
  },
  'react-dom.js': { specifier: 'react-dom', keys: Object.keys(ReactDom), shim: true },
  'react-jsx-runtime.js': {
    specifier: 'react/jsx-runtime',
    keys: Object.keys(JsxRuntime),
    shim: true,
  },
};

let assets: Promise<Record<string, string>> | null = null;

async function buildAssets(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  await Promise.all(
    Object.entries(manifest).map(async ([name, entry]) => {
      const result = await build({
        stdin: {
          contents: shimSource(entry.specifier, entry.keys),
          resolveDir: fileURLToPath(new URL('../../', import.meta.url)),
          sourcefile: name,
          loader: 'js',
        },
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'browser',
        target: 'es2022',
        minify: true,
        legalComments: 'none',
        ...(entry.shim ? { plugins: [reactShimPlugin] } : {}),
        logLevel: 'silent',
      });
      out[name] = result.outputFiles[0]?.text ?? '';
    }),
  );
  return out;
}

/** Built React ES modules, keyed by their `/sandbox/...` file name. */
export function reactAssets(): Promise<Record<string, string>> {
  assets ??= buildAssets().catch((e: unknown) => {
    assets = null;
    throw e;
  });
  return assets;
}

export const REACT_ASSET_NAMES = Object.keys(manifest);

const require = createRequire(import.meta.url);

/** The esbuild-wasm binary (`/sandbox/esbuild.wasm`). */
export async function esbuildWasm(): Promise<Uint8Array> {
  const path = require.resolve('esbuild-wasm/esbuild.wasm');
  return readFile(path);
}

export interface RunnerAsset {
  body: string | Uint8Array;
  contentType: string;
}

/** One sandbox asset by its path under `/sandbox/` (without the prefix). */
export async function runnerAsset(name: string): Promise<RunnerAsset | null> {
  if (name === 'esbuild.wasm') {
    return { body: await esbuildWasm(), contentType: 'application/wasm' };
  }
  const built = await reactAssets();
  const body = built[name];
  return body === undefined ? null : { body, contentType: 'text/javascript; charset=utf-8' };
}

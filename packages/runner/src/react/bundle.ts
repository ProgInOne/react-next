import { build, initialize, type Plugin } from 'esbuild-wasm';
import type { RunError } from '@proginone/run-contract';
import { instrumentJs } from '../prepare/instrument.ts';

/**
 * React bundle step (Phase 1): JSX/TSX files → one ES module with `react` and friends left as
 * bare imports, resolved by the document's import map. Runs inside the runner shell; esbuild-wasm
 * executes the actual build in its own Web Worker. The wasm comes from the local server, never a
 * CDN.
 */

export interface ReactSourceFile {
  path: string;
  content: string;
}

export interface ReactBundle {
  ok: true;
  /** Instrumented ES module (loop guards included). */
  code: string;
  /** Source map from the bundle to the learner files (Phase 2). */
  map: string | null;
  /** CSS from imported `.css` files, in build order. */
  css: string;
  bytes: number;
  ms: number;
}

export type ReactBundleResult = ReactBundle | { ok: false; errors: RunError[]; ms: number };

const VFS = 'pg-vfs';
const REACT_EXTERNAL = /^react(?:-dom)?(?:\/.*)?$/;
const EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '.json', '/index.js', '/index.jsx'];

let initialized: Promise<void> | null = null;

/** Initializes esbuild-wasm once per shell. `wasmURL` is an absolute URL on the local server. */
function ensureInitialized(wasmURL: string): Promise<void> {
  initialized ??= initialize({ wasmURL, worker: true }).catch((e: unknown) => {
    initialized = null;
    throw e;
  });
  return initialized;
}

const normalize = (path: string): string | null => {
  const parts: string[] = [];
  for (const part of path.replace(/^\/+/, '').split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join('/');
};

const dirname = (path: string): string => {
  const i = path.lastIndexOf('/');
  return i < 0 ? '' : path.slice(0, i);
};

const join = (base: string, path: string): string =>
  normalize(base === '' ? path : `${base}/${path}`) ?? path;

const loaderOf = (path: string): 'js' | 'jsx' | 'ts' | 'tsx' | 'json' | 'css' => {
  if (/\.tsx$/i.test(path)) return 'tsx';
  if (/\.ts$/i.test(path)) return 'ts';
  if (/\.jsx$/i.test(path)) return 'jsx';
  if (/\.json$/i.test(path)) return 'json';
  if (/\.css$/i.test(path)) return 'css';
  return 'js';
};

function virtualFs(files: ReadonlyMap<string, string>): Plugin {
  const resolve = (importer: string, path: string): string | null => {
    const base = importer === '' ? '' : dirname(importer);
    const wanted = path.startsWith('/') ? normalize(path) : join(base, path);
    if (wanted === null) return null;
    for (const ext of EXTENSIONS) {
      const candidate = `${wanted}${ext}`;
      if (files.has(candidate)) return candidate;
    }
    return null;
  };

  return {
    name: 'proginone-vfs',
    setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        if (args.kind === 'entry-point') {
          const entry = resolve('', args.path);
          return entry ? { path: entry, namespace: VFS } : undefined;
        }
        if (REACT_EXTERNAL.test(args.path)) return { path: args.path, external: true };
        if (!args.path.startsWith('.') && !args.path.startsWith('/')) {
          return {
            errors: [
              {
                text: `패키지 "${args.path}"는 실행 환경에 없어요. React와 상대 경로 파일만 가져올 수 있어요.`,
              },
            ],
          };
        }
        const resolved = resolve(args.importer, args.path);
        if (resolved === null) {
          return { errors: [{ text: `파일을 찾을 수 없어요: ${args.path}` }] };
        }
        return { path: resolved, namespace: VFS };
      });
      b.onLoad({ filter: /.*/, namespace: VFS }, (args) => ({
        contents: files.get(args.path) ?? '',
        loader: loaderOf(args.path),
      }));
    },
  };
}

const runError = (text: string, file?: string, line?: number, column?: number): RunError => {
  const out: RunError = { phase: 'syntax', name: 'BuildError', message: text };
  if (file !== undefined) {
    out.position = { file: normalize(file) ?? file, line: Math.max(0, (line ?? 1) - 1) };
    if (column !== undefined) out.position.column = column;
  }
  return out;
};

/** Bundles the learner's React files and adds loop guards. */
export async function bundleReact(input: {
  files: readonly ReactSourceFile[];
  entry: string;
  wasmURL: string;
}): Promise<ReactBundleResult> {
  const started = performance.now();
  const files = new Map<string, string>();
  for (const f of input.files) {
    const path = normalize(f.path);
    if (path !== null) files.set(path, f.content);
  }
  const entry = normalize(input.entry);
  if (entry === null || !files.has(entry)) {
    return { ok: false, errors: [runError(`entry 파일이 없어요: ${input.entry}`)], ms: 0 };
  }

  try {
    await ensureInitialized(input.wasmURL);
    const result = await build({
      absWorkingDir: '/',
      entryPoints: [entry],
      bundle: true,
      write: false,
      outdir: '/',
      format: 'esm',
      platform: 'browser',
      target: 'es2022',
      sourcemap: 'external',
      jsx: 'automatic',
      jsxImportSource: 'react',
      external: ['react', 'react/*', 'react-dom', 'react-dom/*'],
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
      plugins: [virtualFs(files)],
    });
    const js = result.outputFiles.find((f) => f.path.endsWith('.js'));
    if (!js) {
      return {
        ok: false,
        errors: [
          runError(
            `번들 결과에 JavaScript가 없어요: ${result.outputFiles.map((f) => f.path).join(', ') || '(빈 목록)'}`,
          ),
        ],
        ms: 0,
      };
    }
    const css = result.outputFiles
      .filter((f) => f.path.endsWith('.css'))
      .map((f) => f.text)
      .join('\n');
    const map = result.outputFiles.find((f) => f.path.endsWith('.map'))?.text ?? null;
    // The blob module has no map file beside it; drop the comment so the browser does not ask.
    const bundleCode = js.text.replace(/^\/\/# sourceMappingURL=.*$/gm, '');
    const instrumented = instrumentJs(bundleCode, { sourceType: 'module', sourceId: 0 });
    if (!instrumented.ok) {
      return {
        ok: false,
        errors: [
          runError(
            instrumented.error.message,
            entry,
            instrumented.error.line,
            instrumented.error.column,
          ),
        ],
        ms: performance.now() - started,
      };
    }
    return {
      ok: true,
      code: instrumented.code,
      map,
      css,
      bytes: new TextEncoder().encode(instrumented.code).length,
      ms: performance.now() - started,
    };
  } catch (e) {
    const messages =
      typeof e === 'object' && e !== null && Array.isArray((e as { errors?: unknown }).errors)
        ? (
            e as {
              errors: {
                text: string;
                location?: { file?: string; line?: number; column?: number };
              }[];
            }
          ).errors
        : [];
    return {
      ok: false,
      errors:
        messages.length > 0
          ? messages.map((m) =>
              runError(m.text, m.location?.file, m.location?.line, m.location?.column),
            )
          : [runError(e instanceof Error ? e.message : String(e))],
      ms: performance.now() - started,
    };
  }
}

import { FormatError } from '@proginone/exercise-ui';

/** Languages the code editor supports (Phase 1 adds JSX/TSX for React). */
export type EditorLanguage = 'js' | 'jsx' | 'tsx' | 'html' | 'css';

/** Editor language for a file path, or `null` for unsupported files. */
export function languageOfPath(path: string): EditorLanguage | null {
  if (/\.m?js$/i.test(path)) return 'js';
  if (/\.jsx$/i.test(path)) return 'jsx';
  if (/\.tsx$/i.test(path)) return 'tsx';
  if (/\.html?$/i.test(path)) return 'html';
  if (/\.css$/i.test(path)) return 'css';
  return null;
}

/** Learner-facing Prettier options: the repo style, narrower for the editor pane. */
const OPTIONS = { singleQuote: true, printWidth: 80, trailingComma: 'all' } as const;

const PARSERS: Readonly<Record<EditorLanguage, string>> = {
  js: 'babel',
  jsx: 'babel',
  tsx: 'typescript',
  html: 'html',
  css: 'css',
};

/**
 * Formats code with Prettier (the "포맷" command, `⇧⌥F`). Prettier and its plugins load on first
 * use so they stay out of the initial bundle. Throws {@link FormatError} for unparsable code.
 */
export async function formatCode(code: string, language: EditorLanguage): Promise<string> {
  const [prettier, babel, estree, html, postcss, typescript] = await Promise.all([
    import('prettier/standalone'),
    import('prettier/plugins/babel'),
    import('prettier/plugins/estree'),
    import('prettier/plugins/html'),
    import('prettier/plugins/postcss'),
    import('prettier/plugins/typescript'),
  ]);
  try {
    return await prettier.format(code, {
      ...OPTIONS,
      parser: PARSERS[language],
      // HTML needs the JS and CSS plugins for inline <script> and <style>.
      plugins: [babel, estree, html, postcss, typescript],
    });
  } catch (error) {
    throw new FormatError(syntaxErrorLine(error));
  }
}

function syntaxErrorLine(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('loc' in error)) return undefined;
  const loc = (error as { loc?: { start?: { line?: unknown } } }).loc;
  const line = loc?.start?.line;
  return typeof line === 'number' ? line : undefined;
}

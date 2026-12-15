import { z } from 'zod';

import { checkListSchema, publicCheckSchema, redactCheck } from '../checks/schema.ts';
import { ExerciseKitError, localIdSchema, uniqueIds } from '@proginone/exercise-core';
import type { ExerciseTypeDef, VerifyIssue } from '../core/types.ts';
import {
  buildCheckRunPlan,
  codeAnswerSchema,
  fileSetSchema,
  gradeWithChecks,
  solutionKeyLines,
  toRunFiles,
  verifyChecks,
  type CodeAnswer,
} from './code-common.ts';

/**
 * docs/design/content-and-exercises.md#web_task-웹-실습 — P0 basic form: a single `index.html`
 * (with inline `<style>`/`<script>`), one preview, DOM/CSS checks. Multiple files, viewport
 * switching and the inspector are P1.
 */
const VERSION = 1;

export const WEB_TASK_ENTRY = 'index.html';

const isReactEntry = (path: string | undefined): boolean =>
  path !== undefined && /\.(jsx|tsx)$/i.test(path);

/** A Next.js App Router page or route handler (`src/app/.../page.jsx`). */
const NEXT_ENTRY = /^src\/app\/(?:.+\/)?(?:page|route)\.(?:jsx|js)$/i;
/** Next projects use the runtime's JavaScript/JSX files only (the image has no TypeScript). */
const NEXT_FILE = /\.(?:jsx|js|css|json)$/i;

/** URL path served by an App Router page/route file; route groups do not add a segment. */
export function nextRouteOf(filePath: string): string | null {
  const match = /^src\/app\/(?:(.+)\/)?(?:page|route)\.(?:jsx|js)$/i.exec(filePath);
  if (!match) return null;
  const segments = (match[1] ?? '')
    .split('/')
    .filter((segment) => segment !== '' && !/^\(.+\)$/.test(segment));
  return `/${segments.join('/')}`;
}

/** Whether a concrete check path is served by a route pattern (`[slug]`, `[...rest]`). */
export function nextRouteMatches(route: string, path: string): boolean {
  const pattern = route.split('/').filter(Boolean);
  const actual = (path.split(/[?#]/, 1)[0] ?? '').split('/').filter(Boolean);
  for (let i = 0; i < pattern.length; i++) {
    const segment = pattern[i] ?? '';
    if (segment.startsWith('[...') || segment.startsWith('[[...')) return true;
    if (i >= actual.length) return false;
    if (segment.startsWith('[') && segment.endsWith(']')) continue;
    if (segment !== actual[i]) return false;
  }
  return pattern.length === actual.length;
}

export const webTaskSpecSchema = z
  .object({
    focus: z.enum(['html', 'css', 'dom', 'project', 'react', 'next']),
    /**
     * The starter is a buggy page the learner fixes (D-069). Content metadata only: it makes the
     * task count as 디버깅 in the type mix (`content-cli` quantity rules), the same as `fix_bug`,
     * which runs without a DOM. Not sent to the client.
     */
    debugging: z.boolean().optional(),
    starter: fileSetSchema,
    /** Reference result (answer key; shown side by side only after the hint ladder). */
    solution: fileSetSchema,
    /** React: the module entry file (e.g. `src/main.jsx`). */
    entry: z.string().max(64).optional(),
    /** Check viewports. P0 uses the first one only. */
    viewports: z.array(z.int().min(320).max(1_920)).min(1).max(3).default([1_280]),
    timers: z.enum(['real', 'virtual']).default('real'),
    checks: checkListSchema,
    milestones: z
      .array(
        z.object({
          id: localIdSchema,
          title: z.string().min(1).max(200),
          checks: z.array(localIdSchema).min(1).max(50),
        }),
      )
      .max(20)
      .optional(),
  })
  .superRefine((spec, ctx) => {
    if (spec.focus === 'react') {
      if (!isReactEntry(spec.entry)) {
        ctx.addIssue({
          code: 'custom',
          message: 'react web_task needs an entry ending in .jsx or .tsx',
          path: ['entry'],
        });
      } else {
        for (const [role, set] of [
          ['starter', spec.starter],
          ['solution', spec.solution],
        ] as const) {
          if (!set.files.some((f) => f.path === spec.entry))
            ctx.addIssue({
              code: 'custom',
              message: `react web_task ${role} is missing the entry ${spec.entry}`,
              path: [role, 'files'],
            });
        }
      }
    } else if (spec.focus === 'next') {
      if (spec.entry !== undefined)
        ctx.addIssue({
          code: 'custom',
          message: 'next web_task derives its entry from src/app',
          path: ['entry'],
        });
      if (spec.timers !== 'real')
        ctx.addIssue({
          code: 'custom',
          message: 'next web_task runs with real timers',
          path: ['timers'],
        });
      for (const [role, set] of [
        ['starter', spec.starter],
        ['solution', spec.solution],
      ] as const) {
        if (!set.files.every((file) => file.path.startsWith('src/')))
          ctx.addIssue({
            code: 'custom',
            message: `next web_task ${role} files must be under src/`,
            path: [role, 'files'],
          });
        if (!set.files.every((file) => NEXT_FILE.test(file.path)))
          ctx.addIssue({
            code: 'custom',
            message: `next web_task ${role} supports .jsx, .js, .css and .json only`,
            path: [role, 'files'],
          });
        if (!set.files.some((file) => /^src\/app\/layout\.(?:jsx|js)$/i.test(file.path)))
          ctx.addIssue({
            code: 'custom',
            message: `next web_task ${role} needs a root layout at src/app/layout.jsx`,
            path: [role, 'files'],
          });
        if (!set.files.some((file) => NEXT_ENTRY.test(file.path)))
          ctx.addIssue({
            code: 'custom',
            message: `next web_task ${role} needs a page under src/app`,
            path: [role, 'files'],
          });
      }
      if (!spec.checks.some((check) => check.kind === 'http'))
        ctx.addIssue({
          code: 'custom',
          message: 'next web_task needs at least one http check',
          path: ['checks'],
        });
    } else {
      for (const [role, set] of [
        ['starter', spec.starter],
        ['solution', spec.solution],
      ] as const) {
        if (set.files.length !== 1 || set.files[0]?.path !== WEB_TASK_ENTRY)
          ctx.addIssue({
            code: 'custom',
            message: `basic web_task has exactly one ${WEB_TASK_ENTRY}`,
            path: [role, 'files'],
          });
      }
      if (spec.entry !== undefined)
        ctx.addIssue({
          code: 'custom',
          message: 'entry is only used by react web_task',
          path: ['entry'],
        });
    }
    const ids = new Set(spec.checks.map((c) => c.id));
    spec.milestones?.forEach((m, i) => {
      for (const id of m.checks) {
        if (!ids.has(id))
          ctx.addIssue({
            code: 'custom',
            message: `unknown check ${id}`,
            path: ['milestones', i, 'checks'],
          });
      }
    });
    if (spec.milestones) {
      uniqueIds(
        spec.milestones.map((m) => m.id),
        ctx,
        ['milestones'],
        'milestone',
      );
    }
    spec.checks.forEach((c, i) => {
      if (c.kind === 'call')
        ctx.addIssue({
          code: 'custom',
          message: 'web_task has no entry function for call checks',
          path: ['checks', i],
        });
    });
  });
export type WebTaskSpec = z.infer<typeof webTaskSpecSchema>;

export const webTaskPublicSpecSchema = z.object({
  focus: z.enum(['html', 'css', 'dom', 'project', 'react', 'next']),
  starter: z.object({ files: z.array(z.object({ path: z.string(), content: z.string() })) }),
  entry: z.string().optional(),
  viewports: z.array(z.int()),
  checks: z.array(publicCheckSchema),
  milestones: z
    .array(z.object({ id: z.string(), title: z.string(), checks: z.array(z.string()) }))
    .optional(),
});
export type WebTaskPublicSpec = z.infer<typeof webTaskPublicSpecSchema>;

const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;
const BLOCK_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/g;
const LINE_COMMENT = /\/\/[^\n]*/g;
const blankAfter = (text: string, ...comments: RegExp[]) =>
  comments.reduce((rest, pattern) => rest.replace(pattern, ''), text).trim() === '';
const elementBodies = (html: string, tag: 'style' | 'script') =>
  [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}\\s*>`, 'gi'))].map(
    (m) => m[1] ?? '',
  );

/**
 * Whether the starter leaves the focused part for the learner to write (작성형, D-084). Decided
 * from the starter text only, so the same spec always gives the same answer:
 * - `html`: the whole file is empty apart from whitespace and HTML comments.
 * - `css`: every `<style>` element is empty apart from whitespace and CSS comments, and there is
 *   no `style` attribute and no stylesheet `<link>` (the given markup is what the CSS styles).
 * - `dom`: every `<script>` element is empty apart from whitespace and JS comments, there is no
 *   `<script src>` and no inline `on…` handler.
 * - `project` tasks and pages to fix (`debugging`) are never writing tasks.
 */
export function webTaskStartsEmpty(
  spec: Pick<WebTaskSpec, 'focus' | 'debugging' | 'starter' | 'entry'>,
) {
  if (spec.debugging === true) return false;
  const html = spec.starter.files.map((f) => f.content).join('\n');
  const markup = html.replace(HTML_COMMENT, '');
  switch (spec.focus) {
    case 'html':
      return blankAfter(html, HTML_COMMENT);
    case 'css':
      return (
        elementBodies(markup, 'style').every((body) => blankAfter(body, BLOCK_COMMENT)) &&
        !/<[a-z][^>]*\sstyle\s*=/i.test(markup) &&
        !/<link\b[^>]*stylesheet/i.test(markup)
      );
    case 'dom':
      return (
        elementBodies(markup, 'script').every((body) =>
          blankAfter(body, BLOCK_COMMENT, LINE_COMMENT),
        ) &&
        !/<script\b[^>]*\ssrc\s*=/i.test(markup) &&
        !/<[a-z][^>]*\son[a-z]+\s*=/i.test(markup)
      );
    case 'project':
    case 'next':
      return false;
    case 'react': {
      const entry = spec.starter.files.find((f) => f.path === spec.entry);
      return entry !== undefined && blankAfter(entry.content, BLOCK_COMMENT, LINE_COMMENT);
    }
  }
}

export const webTask: ExerciseTypeDef<WebTaskSpec, WebTaskPublicSpec, CodeAnswer> = {
  id: 'web_task',
  version: VERSION,
  category: 'production',
  specSchema: webTaskSpecSchema,
  publicSpecSchema: webTaskPublicSpecSchema,
  answerSchema: codeAnswerSchema,
  requiresRun: () => true,
  writing: webTaskStartsEmpty,

  redact(spec) {
    const out: WebTaskPublicSpec = {
      focus: spec.focus,
      starter: { files: spec.starter.files.map(({ path, content }) => ({ path, content })) },
      viewports: spec.viewports,
      checks: spec.checks.map(redactCheck),
    };
    if (spec.entry !== undefined) out.entry = spec.entry;
    if (spec.milestones)
      out.milestones = spec.milestones.map((m) => ({
        id: m.id,
        title: m.title,
        checks: [...m.checks],
      }));
    return out;
  },

  buildRunPlan(spec, answer, options) {
    if (spec.focus === 'react') {
      if (spec.entry === undefined || !answer.files.some((f) => f.path === spec.entry)) {
        throw new ExerciseKitError(
          'INVALID_ANSWER',
          `react web_task needs ${spec.entry ?? 'entry'}`,
        );
      }
      return buildCheckRunPlan({
        mode: 'react',
        files: toRunFiles(answer.files, ['jsx', 'tsx', 'js', 'css']),
        entry: spec.entry,
        checks: spec.checks,
        options,
        viewports: spec.viewports,
        timers: spec.timers,
      });
    }
    if (spec.focus === 'next') {
      const files = toRunFiles(answer.files, ['jsx', 'js', 'css', 'json']);
      const entry = files.find((file) => NEXT_ENTRY.test(file.path));
      if (!files.every((file) => file.path.startsWith('src/')) || entry === undefined) {
        throw new ExerciseKitError(
          'INVALID_ANSWER',
          'next web_task needs an App Router page or route under src/app',
        );
      }
      return buildCheckRunPlan({
        mode: 'next',
        files,
        entry: entry.path,
        checks: spec.checks,
        options,
        timers: 'real',
      });
    }
    if (answer.files.length !== 1 || answer.files[0]?.path !== WEB_TASK_ENTRY) {
      throw new ExerciseKitError(
        'INVALID_ANSWER',
        `basic web_task accepts exactly one ${WEB_TASK_ENTRY}`,
      );
    }
    return buildCheckRunPlan({
      mode: 'dom',
      files: toRunFiles(answer.files, ['html']),
      entry: WEB_TASK_ENTRY,
      checks: spec.checks,
      options,
      viewports: spec.viewports,
      timers: spec.timers,
    });
  },

  grade({ spec, run, serverFindings }) {
    return gradeWithChecks({
      typeId: 'web_task',
      version: VERSION,
      checks: spec.checks,
      run,
      serverFindings,
      milestones: spec.milestones,
    });
  },

  verify(spec) {
    const isNext = spec.focus === 'next';
    const issues: VerifyIssue[] = verifyChecks(spec.checks, {
      allowDom: !isNext,
      hasEntry: false,
      allowHttp: isNext,
    });
    if (isNext) {
      const routes = spec.solution.files
        .map((file) => nextRouteOf(file.path))
        .filter((route): route is string => route !== null);
      const hasNotFound = spec.solution.files.some((file) =>
        /^src\/app\/not-found\.(?:jsx|js)$/i.test(file.path),
      );
      const expectsNotFound = (status: unknown): boolean =>
        status === 404 ||
        (typeof status === 'object' &&
          status !== null &&
          (status as { min?: unknown }).min !== undefined &&
          (status as { max?: unknown }).max !== undefined &&
          Number((status as { min?: unknown }).min) <= 404 &&
          Number((status as { max?: unknown }).max) >= 404);
      spec.checks.forEach((check, index) => {
        if (check.kind !== 'http') {
          issues.push({
            severity: 'error',
            code: 'NEXT_CHECK_KIND',
            message: 'Next.js 문제는 http 체크만 쓸 수 있습니다.',
            path: `checks.${index}`,
          });
          return;
        }
        if (
          !routes.some((route) => nextRouteMatches(route, check.path)) &&
          !(hasNotFound && expectsNotFound(check.expect.status))
        ) {
          issues.push({
            severity: 'error',
            code: 'NEXT_CHECK_ROUTE_MISSING',
            message: `참조 정답에 ${check.path} 경로가 없습니다.`,
            path: `checks.${index}.path`,
          });
        }
      });
    }
    if (!isNext && spec.viewports.length > 1) {
      issues.push({
        severity: 'warning',
        code: 'WEB_TASK_MULTI_VIEWPORT_P1',
        message: '여러 뷰포트는 P1입니다. v0.1은 체크별 viewport만 반영합니다.',
        path: 'viewports',
      });
    }
    return issues;
  },

  leakFingerprints(spec) {
    return solutionKeyLines(spec.solution.files, spec.starter.files);
  },
};

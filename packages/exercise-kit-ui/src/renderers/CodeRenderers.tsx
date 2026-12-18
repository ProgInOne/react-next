import type {
  FixBugPublicSpec,
  ImplementFunctionPublicSpec,
  PublicCheck,
  WebTaskPublicSpec,
} from '@proginone/exercise-kit';
import type { RunResult } from '@proginone/run-contract';
import { Bug, Loader2, Server } from 'lucide-react';
import type { ReactNode } from 'react';
import { PreviewFrame, type PreviewFrameProps } from '../preview/PreviewFrame.tsx';
import { CodeWorkspace, type CodeRendererProps } from './CodeWorkspace.tsx';

export type ImplementFunctionProps = CodeRendererProps<ImplementFunctionPublicSpec>;

/**
 * `implement_function` (content-and-exercises.md#implement_function-함수-구현): editor with the
 * starter code, test list (visible tests show input/expected, hidden ones their description) and
 * console. 초기화 restores the starter code.
 */
export function ImplementFunction({ spec, ...props }: ImplementFunctionProps) {
  return (
    <CodeWorkspace
      {...props}
      starterFiles={spec.starter.files}
      checks={spec.checks}
      entry={spec.entry}
      timeoutMs={props.timeoutMs ?? spec.limits?.timeoutMs ?? 3000}
    />
  );
}

export type FixBugProps = CodeRendererProps<FixBugPublicSpec>;

/**
 * `fix_bug` (content-and-exercises.md#fix_bug-버그-수정): the symptom above the buggy code, same
 * workspace as `implement_function`. 초기화 restores the buggy code.
 */
export function FixBug({ spec, ...props }: FixBugProps) {
  return (
    <CodeWorkspace
      {...props}
      starterFiles={spec.buggy.files}
      checks={spec.checks}
      entry={spec.entry}
      timeoutMs={props.timeoutMs ?? spec.limits?.timeoutMs ?? 3000}
      intro={
        <div className="pi-ex-symptom">
          <Bug size={16} aria-hidden="true" />
          <div>
            <p className="pi-ex-symptom__title">증상</p>
            <p>{spec.bugDescription}</p>
            {spec.maxEditDistance !== undefined && (
              <p className="pi-ex-symptom__note">
                코드를 새로 쓰지 말고 버그가 있는 부분만 고쳐 보세요.
              </p>
            )}
          </div>
        </div>
      }
    />
  );
}

export interface WebTaskProps extends CodeRendererProps<WebTaskPublicSpec> {
  /** Preview container props: packages/runner mounts the sandboxed document via `mountRef`. */
  preview?: Omit<PreviewFrameProps, 'label'>;
}

/** Quick-feedback pass/fail of a visible public HTTP check against one observation. */
function httpCheckPassed(
  check: PublicCheck,
  obs: RunResult['observations'][number],
): boolean | null {
  if (obs.op !== 'http') return false;
  const expect = check['expect'];
  if (typeof expect !== 'object' || expect === null) return null;
  const e = expect as Record<string, unknown>;
  const status = e['status'];
  if (status !== undefined) {
    if (obs.statusCode === null) return false;
    const ok =
      typeof status === 'number'
        ? obs.statusCode === status
        : typeof status === 'object' &&
          status !== null &&
          (typeof (status as Record<string, unknown>)['min'] !== 'number' ||
            obs.statusCode >= ((status as Record<string, unknown>)['min'] as number)) &&
          (typeof (status as Record<string, unknown>)['max'] !== 'number' ||
            obs.statusCode <= ((status as Record<string, unknown>)['max'] as number));
    if (!ok) return false;
  }
  const headers = e['headers'];
  if (typeof headers === 'object' && headers !== null) {
    for (const [name, wanted] of Object.entries(headers as Record<string, unknown>)) {
      const actual = Object.entries(obs.headers).find(
        ([h]) => h.toLowerCase() === name.toLowerCase(),
      )?.[1];
      if (actual === undefined) return false;
      if (typeof wanted === 'string') {
        if (!actual.toLowerCase().includes(wanted.toLowerCase())) return false;
      } else if (
        typeof wanted === 'object' &&
        wanted !== null &&
        actual !== (wanted as { equals?: unknown }).equals
      ) {
        return false;
      }
    }
  }
  const body = e['body'];
  if (typeof body === 'object' && body !== null) {
    if (obs.truncated) return false;
    const b = body as Record<string, unknown>;
    const trim = b['trim'] !== false;
    const caseSensitive = b['caseSensitive'] !== false;
    const norm = (text: string) => {
      const t = trim ? text.trim().replace(/\s+/g, ' ') : text;
      return caseSensitive ? t : t.toLowerCase();
    };
    const actual = norm(obs.body);
    if (typeof b['equals'] === 'string' && actual !== norm(b['equals'])) return false;
    if (typeof b['includes'] === 'string' && !actual.includes(norm(b['includes']))) return false;
  }
  return true;
}

/** The async Next.js run's build log and HTTP observations (no sandboxed preview here). */
function NextRunPanel({
  run,
  runError,
  running,
  checks,
}: {
  run: RunResult | null | undefined;
  runError?: string | null | undefined;
  running: boolean;
  checks: readonly PublicCheck[];
}) {
  const httpChecks = checks.filter((check) => check.kind === 'http');
  const observations = (run?.observations ?? []).filter((obs) => obs.op === 'http');
  const checked = observations.map((obs) => ({
    obs,
    check: httpChecks.find((c) => c.id === obs.id),
  }));
  const verdicts = checked
    .map(({ check, obs }) => (check ? httpCheckPassed(check, obs) : null))
    .filter((v): v is boolean => v !== null);
  const allPassed = verdicts.length > 0 && verdicts.every(Boolean);
  return (
    <section
      className="pi-ex-preview pi-ex-next-run"
      aria-label="Next.js 실행 결과"
      aria-busy={running || undefined}
    >
      <header className="pi-ex-preview__toolbar">
        <h3 className="pi-ex-preview__title">
          <Server size={14} aria-hidden="true" /> Next.js 실행
        </h3>
        <span role="status" className="pi-ex-preview__status">
          {running ? (
            <>
              <Loader2 size={14} aria-hidden="true" className="pi-ex-next-run__spin" />
              빌드하고 있어요…
            </>
          ) : runError ? (
            runError === '실행을 중지했어요.' ? (
              '실행을 중지했어요.'
            ) : (
              '실행에 문제가 있어요.'
            )
          ) : run ? (
            run.status !== 'completed' ? (
              '실행에 문제가 있어요.'
            ) : verdicts.length === 0 || allPassed ? (
              '실행을 마쳤어요.'
            ) : (
              '확인이 필요한 응답이 있어요.'
            )
          ) : (
            '아직 실행하지 않았어요.'
          )}
        </span>
      </header>
      <div className="pi-ex-next-run__body">
        {!running && !run && (
          <p className="pi-ex-next-run__hint">
            실행을 누르면 격리된 컨테이너에서 <code>next build</code>와 <code>next start</code>를
            거쳐 HTTP 응답을 확인해요. 제출하면 서버가 같은 프로젝트를 다시 실행해 채점해요.
          </p>
        )}
        {run !== null && run !== undefined && run.errors.length > 0 && (
          <ul className="pi-ex-next-run__errors" aria-label="실행 오류">
            {run.errors.map((error, index) => (
              <li key={`${error.name}-${String(index)}`}>
                <strong>{error.name}</strong> {error.message}
              </li>
            ))}
          </ul>
        )}
        {observations.length > 0 && (
          <ul className="pi-ex-next-run__http" aria-label="HTTP 응답">
            {checked.map(({ obs, check }) => {
              const rawPath = check?.['path'];
              const path =
                typeof rawPath === 'string' ? rawPath : obs.id === 'next-root' ? '/' : obs.id;
              const rawMethod = check?.['method'];
              const method = typeof rawMethod === 'string' ? rawMethod : 'GET';
              const description = check?.['description'];
              const passed = check ? httpCheckPassed(check, obs) : obs.statusCode !== null;
              return (
                <li key={obs.id}>
                  <span className="pi-ex-next-run__method">{method}</span>
                  <code>{path}</code>
                  {typeof description === 'string' && (
                    <span className="pi-ex-next-run__desc">{description}</span>
                  )}
                  <span className="pi-ex-next-run__status" data-ok={passed ? 'true' : 'false'}>
                    {obs.statusCode ?? obs.error?.message ?? '응답 없음'}
                  </span>
                  {check && (
                    <span className="pi-ex-next-run__result">{passed ? '통과' : '실패'}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {run?.status === 'completed' && observations.length === 0 && (
          <p className="pi-ex-next-run__hint">확인할 HTTP 검사가 없어요.</p>
        )}
      </div>
    </section>
  );
}

/**
 * `web_task` basic form (content-and-exercises.md#web_task-웹-실습): editor | preview, with the
 * requirement checklist filled on each run. `focus: dom` opens the console first; milestones group
 * the checklist. `focus: next` replaces the preview with the server run's build log and HTTP
 * observations.
 */
export function WebTask({ spec, preview, ...props }: WebTaskProps): ReactNode {
  const isNext = spec.focus === 'next';
  return (
    <CodeWorkspace
      {...props}
      starterFiles={spec.starter.files}
      entry={spec.entry}
      checks={spec.checks}
      milestones={spec.milestones}
      layout="web"
      checksTitle="요구사항"
      defaultResultTab={spec.focus === 'dom' || isNext ? 'console' : 'tests'}
      {...(isNext ? { timeoutMs: 180_000 } : {})}
      preview={
        isNext ? (
          <NextRunPanel
            run={props.run}
            runError={props.runError}
            running={props.running ?? false}
            checks={spec.checks}
          />
        ) : (
          <PreviewFrame {...preview} />
        )
      }
    />
  );
}

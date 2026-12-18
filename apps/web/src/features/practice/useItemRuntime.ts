import type { PreviewStatus, RenderableExercise } from '@proginone/exercise-kit-ui';
import type { RunResult } from '@proginone/run-contract';
import type { ItemRuntime, ItemRuntimeInput } from '@proginone/web-kit/language';
import { useEffect, useRef, useState } from 'react';
import { runNextApp } from '../../api/next-runs.ts';
import { fetchRunPlan } from '../../api/queries.ts';
import { examplePlan, statusMessage } from '../runner/plans.ts';
import { codeFilesOf, runSummaryOf } from '../tutor/context.ts';
import { codeFilesOfAnswer } from './code-files.ts';
import { isNextWebTask, nextStatusMessage, previewChecks } from './next-preview.ts';
import { CODE_TYPES } from './types.ts';
import { useExerciseRunner } from './useExerciseRunner.ts';

/**
 * `run.useItemRuntime` of this app's language kit (D-004, D-016). React/code problems run in the
 * browser (packages/runner); a Next.js `web_task` gets a preview runtime that starts the app's
 * async container route, while the server grades the submitted files on its own. The shared
 * practice item is keyed by item id, so the kind is fixed for the hook's lifetime.
 */
export function useReactNextItemRuntime(input: ItemRuntimeInput): ItemRuntime {
  const exercise = input.exercise as RenderableExercise;
  const isNext = isNextWebTask(exercise);
  // eslint-disable-next-line react-hooks/rules-of-hooks -- item keyed; kind fixed per item
  return isNext ? useNextItemRuntime(input) : useBrowserItemRuntime(input);
}

/**
 * Next.js `web_task`: "실행" starts the container route and shows the build log and HTTP
 * observations. Submission sends only the files; the server's `RunSource` runs and grades them.
 */
function useNextItemRuntime(input: ItemRuntimeInput): ItemRuntime {
  const { view, answer, submitting, onError, clearError } = input;
  const exercise = input.exercise as Extract<RenderableExercise, { typeId: 'web_task' }>;
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const work = useRef({ answer, run });
  useEffect(() => {
    work.current = { answer, run };
  });
  useEffect(
    () => () => {
      abort.current?.abort();
    },
    [],
  );

  const start = async () => {
    if (running || submitting || !view.requiresRun) return;
    const controller = new AbortController();
    abort.current = controller;
    setRunning(true);
    setRun(null);
    setRunError(null);
    clearError();
    try {
      const files = codeFilesOfAnswer(answer) ?? [];
      setRun(await runNextApp(files, previewChecks(exercise.spec), controller.signal));
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        setRunError('실행을 중지했어요.');
      } else {
        setRunError(e instanceof Error ? e.message : 'Next.js 실행에 실패했습니다.');
        onError(e);
      }
    } finally {
      abort.current = null;
      setRunning(false);
    }
  };

  return {
    rendererProps: {
      onRun: () => void start(),
      onStop: () => abort.current?.abort(),
      running: running || submitting,
      run,
      runError,
    },
    // Next grades on the server from the files; the browser sends no run result.
    beforeSubmit: () => Promise.resolve({}),
    reset: () => {
      setRun(null);
      setRunError(null);
    },
    note: run ? nextStatusMessage(run) : runError,
    onRunShortcut: () => void start(),
    tutor: {
      code: () => codeFilesOf(work.current.answer),
      run: (checks) => {
        const summary = runSummaryOf(work.current.run, checks);
        if (summary || !checks) return summary;
        return {
          status: 'graded',
          console: [],
          error: null,
          failedChecks: checks
            .filter((c) => c.visible && !c.passed)
            .slice(0, 20)
            .map((c) => ({
              id: c.id.slice(0, 120),
              description: (c.description ?? c.id).slice(0, 500),
            })),
        };
      },
      hasRun: run !== null || runError !== null,
    },
  };
}

/** Browser-run problems: React, DOM, JS output and the predict-output "실제로 실행". */
function useBrowserItemRuntime(input: ItemRuntimeInput): ItemRuntime {
  const { view, answer, graded, submitting, onError, clearError } = input;
  const exercise = input.exercise as RenderableExercise;
  const isCode = CODE_TYPES.has(exercise.typeId);
  const isWeb = exercise.typeId === 'web_task';
  const canRun = view.requiresRun && isCode;
  const runner = useExerciseRunner();
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<RunResult | null>(null);
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus>('idle');
  const [actual, setActual] = useState<RunResult | null>(null);

  // What the tutor sees: read when a question or AI hint is sent.
  const work = useRef({ answer, run });
  useEffect(() => {
    work.current = { answer, run };
  });

  const runInteractive = async () => {
    if (!view.requiresRun || running) return;
    setRunning(true);
    clearError();
    if (isWeb) setPreviewStatus('loading');
    try {
      const plan = await fetchRunPlan(view.id, { answer, purpose: 'interactive' });
      const res = isWeb ? await runner.preview(plan) : await runner.hidden(plan);
      setRun(res);
      if (isWeb) setPreviewStatus(res.status === 'crashed' ? 'error' : 'ready');
    } catch (e) {
      onError(e);
      if (isWeb) setPreviewStatus('error');
    } finally {
      setRunning(false);
    }
  };

  // predict_output: after grading, run the snippet to compare with the prediction.
  const runActual =
    exercise.typeId === 'predict_output' && exercise.spec.lang === 'js'
      ? async () => {
          setRunning(true);
          try {
            setActual(await runner.hidden(examplePlan('js', exercise.spec.code)));
          } catch (e) {
            onError(e);
          } finally {
            setRunning(false);
          }
        }
      : undefined;

  return {
    rendererProps: {
      ...(canRun
        ? {
            onRun: () => void runInteractive(),
            onStop: runner.abort,
            running: running || submitting,
            run,
          }
        : {}),
      ...(graded && runActual ? { onRunActual: () => void runActual(), actual } : {}),
      ...(isWeb
        ? {
            preview: {
              mountRef: runner.previewMount,
              status: previewStatus,
              onRefresh: () => void runInteractive(),
              ...(runner.previewNotice === null ? {} : { notice: runner.previewNotice }),
              documentTitle: runner.previewTitle,
            },
          }
        : {}),
    },
    // The grading run: the server checks the result the browser sends with the answer.
    beforeSubmit: async (submitted) => {
      if (!view.requiresRun) return {};
      const plan = await fetchRunPlan(view.id, { answer: submitted, purpose: 'grading' });
      const runResult = await runner.hidden(plan);
      setRun(runResult);
      return { runResult };
    },
    // A graded web task shows its page again (the grading run is hidden).
    afterGraded: () => {
      if (isWeb) void runInteractive();
    },
    reset: () => {
      setActual(null);
    },
    note: isCode && run ? statusMessage(run) : null,
    onRunShortcut: canRun ? () => void runInteractive() : undefined,
    tutor: {
      code: () => (isCode ? codeFilesOf(work.current.answer) : null),
      run: (checks) => runSummaryOf(work.current.run, checks),
      hasRun: run !== null,
    },
  };
}

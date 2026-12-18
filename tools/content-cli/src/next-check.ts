/**
 * Real-Docker verification of Next.js `web_task` content (D-015, D-023).
 *
 * For every approved Next web_task, the reference solution must pass all required checks and the
 * starter must fail at least one. This is not part of the default CI (D-015 forbids Next containers
 * there); run it locally with Docker, or manually through the `Next content check` workflow.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { buildRunPlan, gradeSubmission, parseSpec } from '@proginone/exercise-kit';
import { NextRunner } from '@proginone/next-runner';
import YAML from 'yaml';

interface ExerciseSource {
  id: string;
  type: string;
  spec: Record<string, unknown>;
  review?: { status?: string };
}

interface Task {
  file: string;
  data: ExerciseSource;
}

interface ModeResult {
  mode: 'solution' | 'starter';
  ok: boolean;
  messages: string[];
}

const args = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const concurrency = Math.max(1, Number(option('--concurrency') ?? 2));
const filter = option('--filter');
const contentDir = option('--dir') ?? 'content/courses';
const verbose = args.includes('--verbose');

function yamlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return yamlFiles(path);
    return entry.name.endsWith('.yaml') ? [path] : [];
  });
}

function isNextTask(data: unknown): data is ExerciseSource {
  if (typeof data !== 'object' || data === null) return false;
  const ex = data as Partial<ExerciseSource> & { spec?: { focus?: unknown } };
  return (
    ex.type === 'web_task' &&
    ex.spec?.focus === 'next' &&
    ex.review?.status === 'approved' &&
    typeof ex.id === 'string'
  );
}

function loadTasks(): Task[] {
  return yamlFiles(contentDir)
    .flatMap((file) => {
      try {
        const data: unknown = YAML.parse(readFileSync(file, 'utf8'));
        return isNextTask(data) ? [{ file, data }] : [];
      } catch {
        return [
          {
            file,
            data: { id: file, type: 'parse_error', spec: {}, review: { status: 'approved' } },
          },
        ];
      }
    })
    .filter(({ data }) => !filter || data.id.includes(filter))
    .sort((a, b) => a.data.id.localeCompare(b.data.id));
}

async function verifyMode(
  runner: NextRunner,
  data: ExerciseSource,
  mode: ModeResult['mode'],
): Promise<ModeResult> {
  const messages: string[] = [];
  try {
    if (data.type !== 'web_task') {
      return { mode, ok: false, messages: ['YAML 파일을 읽지 못했습니다.'] };
    }
    const spec = parseSpec(data.type, data.spec) as {
      starter: { files: { path: string; content: string }[] };
      solution: { files: { path: string; content: string }[] };
    };
    const answer = { files: mode === 'solution' ? spec.solution.files : spec.starter.files };
    const plan = buildRunPlan({ typeId: data.type, spec, answer, purpose: 'verification' });
    const run = await runner.run(plan);
    const grade = gradeSubmission({ typeId: data.type, spec, answer, run });
    const required = (grade.checkResults ?? []).filter(
      (check) => check.required && check.kind !== 'static',
    );
    const failed = required.filter((check) => !check.passed);
    if (run.status === 'crashed' || run.status === 'aborted') {
      messages.push(`실행 환경 문제: ${run.status} ${run.errors[0]?.message ?? ''}`.trim());
    } else if (required.length === 0) {
      messages.push('필수 실행 체크가 없습니다.');
    } else if (mode === 'solution') {
      if (failed.length > 0) {
        messages.push(`참조 정답 필수 체크 실패: ${failed.map((c) => c.id).join(', ')}`);
      } else if (!grade.correct) {
        messages.push('참조 정답이 correct가 아닙니다.');
      }
    } else if (failed.length === 0) {
      messages.push('시작 코드가 이미 모든 필수 체크를 통과합니다.');
    } else if (run.errors.length > 0 && verbose) {
      messages.push(`시작 코드 실행 오류(의도 가능): ${run.errors[0]?.message ?? ''}`);
    }
    return { mode, ok: messages.length === 0, messages };
  } catch (error) {
    return {
      mode,
      ok: false,
      messages: [error instanceof Error ? error.message : String(error)],
    };
  }
}

async function main() {
  const tasks = loadTasks();
  if (tasks.length === 0) {
    console.error('검증할 Next web_task가 없습니다.');
    process.exit(1);
  }
  const imageRunner = new NextRunner();
  const image = await imageRunner.ensureImage();
  console.log(
    `Next web_task 검증: ${tasks.length}개 (동시 ${concurrency}, 이미지 ${image.built ? '새로 빌드' : '재사용'})`,
  );
  const runners = Array.from({ length: concurrency }, () => new NextRunner());
  let next = 0;
  const failures: { id: string; file: string; results: ModeResult[] }[] = [];
  const worker = async (runner: NextRunner) => {
    while (next < tasks.length) {
      const task = tasks[next++];
      if (!task) break;
      const solution = await verifyMode(runner, task.data, 'solution');
      const starter = await verifyMode(runner, task.data, 'starter');
      const ok = solution.ok && starter.ok;
      if (verbose || !ok) {
        console.log(`${ok ? '✓' : '✗'} ${task.data.id} (${relative(process.cwd(), task.file)})`);
      }
      if (!ok) failures.push({ id: task.data.id, file: task.file, results: [solution, starter] });
    }
  };
  await Promise.all(runners.map((runner) => worker(runner)));
  if (failures.length > 0) {
    console.error(`\n실패 ${failures.length}/${tasks.length}`);
    for (const failure of failures) {
      console.error(`- ${failure.id} (${failure.file})`);
      for (const result of failure.results) {
        for (const message of result.messages) console.error(`  [${result.mode}] ${message}`);
      }
    }
    process.exit(1);
  }
  console.log(`\n통과 ${tasks.length}/${tasks.length}: 참조 정답 통과·시작 코드 실패`);
}

await main();

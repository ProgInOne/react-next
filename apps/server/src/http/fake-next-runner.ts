import type { Observation, RunPlan, RunResult } from '@proginone/run-contract';

/**
 * Test-only Next runner (`PROGINONE_NEXT_RUNNER=fake`): deterministic build/HTTP results without
 * Docker. E2E uses it so CI keeps the "no Next container" rule (D-015); local Docker checks use
 * the real `NextRunner`. A project with `BUILD_FAIL` in any file fails the build.
 */
export class FakeNextRunner {
  async run(plan: RunPlan): Promise<RunResult> {
    await new Promise((resolve) => setTimeout(resolve, 120));
    if (plan.mode !== 'next') throw new Error('FakeNextRunner는 mode: next 계획만 실행합니다.');
    const source = plan.files.map((file) => file.content).join('\n');
    const failed = source.includes('BUILD_FAIL');
    const observations: Observation[] = [];
    for (const step of plan.checks.steps) {
      if (step.op !== 'http') continue;
      if (failed) {
        observations.push({
          op: 'http',
          id: step.id,
          status: 'error',
          statusCode: null,
          headers: {},
          body: '',
          truncated: false,
          error: { name: 'NextBuildError', message: '빌드에 실패했습니다.' },
        });
        continue;
      }
      const health = step.path.startsWith('/api/health');
      const body = health ? '{"ok":true}' : source.slice(0, 500_000);
      observations.push({
        op: 'http',
        id: step.id,
        status: 'ok',
        statusCode: 200,
        headers: { 'content-type': health ? 'application/json' : 'text/html; charset=utf-8' },
        body,
        truncated: !health && source.length > 500_000,
      });
    }
    return {
      v: 1,
      type: 'result',
      runId: 'fake-next-run',
      status: failed ? 'error' : 'completed',
      durationMs: 120,
      console: [
        { seq: 1, level: 'info', args: [{ t: 'string', v: 'Next.js 빌드 (테스트 러너)' }], at: 0 },
      ],
      consoleTruncated: false,
      droppedConsoleEntries: 0,
      errors: failed
        ? [{ phase: 'runtime', name: 'NextBuildError', message: '빌드에 실패했습니다.' }]
        : [],
      observations,
      pendingAtEnd: { timers: 0, intervals: 0 },
    };
  }

  runPlan(plan: RunPlan): Promise<RunResult> {
    return this.run(plan);
  }
}

import type { RunPlan } from '@proginone/run-contract';
import { describe, expect, it } from 'vitest';
import { consoleEntries, httpObservations } from './runner.ts';

const plan = {
  v: 1,
  mode: 'next',
  purpose: 'verification',
  files: [{ path: 'src/app/page.jsx', language: 'jsx', content: 'export default () => null;' }],
  entry: 'src/app/page.jsx',
  timers: 'real',
  checks: {
    v: 1,
    expose: [],
    steps: [
      { op: 'http', id: 'home', path: '/', method: 'GET' },
      { op: 'http', id: 'missing', path: '/no', method: 'GET' },
    ],
  },
} as unknown as RunPlan;

describe('Next runner result mapping', () => {
  it('maps HTTP results to v1 observations and marks missing checks', () => {
    const observations = httpObservations(plan, [
      { id: 'home', statusCode: 200, headers: { 'content-type': 'text/html' }, body: 'ok' },
    ]);
    expect(observations).toHaveLength(2);
    expect(observations[0]).toMatchObject({
      op: 'http',
      id: 'home',
      status: 'ok',
      statusCode: 200,
      body: 'ok',
    });
    expect(observations[1]).toMatchObject({ op: 'http', id: 'missing', status: 'error' });
  });

  it('maps request errors to error observations', () => {
    const [observation] = httpObservations(plan, [{ id: 'home', error: 'ECONNREFUSED' }]);
    expect(observation).toMatchObject({
      op: 'http',
      id: 'home',
      status: 'error',
      statusCode: null,
      error: { name: 'HttpRequestError', message: 'ECONNREFUSED' },
    });
  });

  it('keeps console output bounded and marks error lines', () => {
    const { entries, truncated } = consoleEntries('ready\nError: boom\n');
    expect(truncated).toBe(false);
    expect(entries.map((entry) => entry.level)).toEqual(['info', 'error']);
    expect(entries[1]?.args).toEqual([{ t: 'string', v: 'Error: boom' }]);
  });
});

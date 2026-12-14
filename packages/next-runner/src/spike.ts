import { NextRunner } from './runner.ts';

// Phase 3 spike: a minimal Next.js App Router project with a page and a route handler.
// Run with `pnpm --filter @proginone/next-runner spike` (Docker required; no network in the run).
const files = [
  {
    path: 'src/app/layout.jsx',
    language: 'jsx',
    content: `export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
`,
  },
  {
    path: 'src/app/page.jsx',
    language: 'jsx',
    content: `export default function Page() {
  return (
    <main>
      <h1>안녕, Next!</h1>
    </main>
  );
}
`,
  },
  {
    path: 'src/app/api/health/route.js',
    language: 'js',
    content: `export function GET() {
  return Response.json({ ok: true, service: 'next' });
}
`,
  },
  {
    path: 'src/app/api/forge/route.js',
    language: 'js',
    content: `import { writeFile } from 'node:fs/promises';

export async function GET() {
  try {
    await writeFile('/result/forged.txt', 'forged');
    return Response.json({ forged: true });
  } catch (error) {
    return Response.json({ forged: false, code: error.code ?? 'unknown' });
  }
}
`,
  },
] as const;

const plan = {
  v: 1,
  mode: 'next',
  purpose: 'verification',
  files,
  entry: 'src/app/page.jsx',
  timers: 'real',
  checks: {
    v: 1,
    expose: [],
    steps: [
      { op: 'http', id: 'home', path: '/', method: 'GET' },
      { op: 'http', id: 'health', path: '/api/health', method: 'GET' },
      { op: 'http', id: 'forge', path: '/api/forge', method: 'GET' },
    ],
  },
} as const;

const runner = new NextRunner();
for (let i = 0; i < 2; i++) {
  const outcome = await runner.runWithMetrics(plan as never);
  process.stdout.write(
    `${JSON.stringify(
      {
        run: i + 1,
        metrics: outcome.metrics,
        status: outcome.result.status,
        errors: outcome.result.errors,
        observations: outcome.result.observations,
      },
      null,
      2,
    )}\n`,
  );
}

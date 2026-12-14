import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { newLessonSet } from './practice-api.ts';

const LESSON_ID = 'react-core.start.components';
const LESSON = `/learn/${LESSON_ID}`;

const GREETING_SOLUTION = `function Greeting({ name }) {
  return <h1>안녕하세요, {name}!</h1>;
}

export default function App() {
  return <Greeting name="코코" />;
}
`;

/** Solutions of the four React practice exercises, keyed by exercise id. */
const SOLUTIONS: Record<string, string> = {
  'react-core.start.components.props-greeting': `function Greeting({ name }) {
  return <h1>반가워요, {name}!</h1>;
}

export default function App() {
  return <Greeting name="루나" />;
}
`,
  'react-core.start.components.counter': `import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <main>
      <p>count: {count}</p>
      <button type="button" onClick={() => setCount(count + 1)}>+1</button>
    </main>
  );
}
`,
  'react-core.start.components.list-key': `const fruits = [
  { id: 'apple', name: '사과' },
  { id: 'banana', name: '바나나' },
  { id: 'cherry', name: '체리' },
];

export default function App() {
  return (
    <main>
      <h1>과일 목록</h1>
      <ul>
        {fruits.map((fruit) => (
          <li key={fruit.id}>{fruit.name}</li>
        ))}
      </ul>
    </main>
  );
}
`,
  'react-core.start.components.toggle': `import { useState } from 'react';

export default function App() {
  const [visible, setVisible] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setVisible(!visible)}>
        설명 {visible ? '숨기기' : '보기'}
      </button>
      {visible && <p>React는 화면을 컴포넌트로 나눠요.</p>}
    </main>
  );
}
`,
};

async function setItems(page: Page, request: APIRequestContext, setId: string) {
  await page.goto('/settings/appearance');
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const res = await request.get(new URL(`/api/v1/practice-sets/${setId}`, page.url()).href, {
    headers: { 'x-proginone-token': token },
  });
  expect(res.ok()).toBe(true);
  const set = (await res.json()) as { items: { exerciseId: string }[] };
  return set.items;
}

async function replaceEditor(page: Page, scope: ReturnType<Page['locator']>, code: string) {
  const editor = scope.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('reads a React lesson and runs a JSX TryIt in the sandbox', async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByRole('heading', { level: 1, name: '컴포넌트와 상태' })).toBeVisible();

  const check = page.locator('.lesson-inline-check').first();
  await check.locator('label', { hasText: '<Greeting />' }).click();
  await check.getByRole('button', { name: /확실해요/ }).click();
  await expect(check.getByRole('heading', { name: '정답이에요.' })).toBeVisible();

  const tryIt = page.locator('.lesson-try');
  await tryIt.getByRole('button', { name: 'src/App.jsx' }).click();
  await replaceEditor(page, tryIt, GREETING_SOLUTION);

  const external: string[] = [];
  const cspViolations: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    const local =
      url.hostname === '127.0.0.1' ||
      url.hostname === 'localhost' ||
      url.hostname.endsWith('.localhost');
    if (!local && url.protocol !== 'blob:' && url.protocol !== 'data:') external.push(req.url());
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /content security policy/i.test(msg.text())) {
      cspViolations.push(msg.text());
    }
  });
  await page.evaluate(() => {
    (globalThis as { __proginoneRunnerBundles?: unknown[] }).__proginoneRunnerBundles = [];
  });

  // Run first: the preview shows the rendered JSX. The shell bundles with esbuild-wasm.
  const coldStart = Date.now();
  await tryIt.getByRole('button', { name: /실행/ }).click();
  const preview = page
    .frameLocator('iframe[title="코드 실행 결과"]:not([aria-hidden="true"])')
    .frameLocator('iframe[title="React 미리보기"]');
  await expect(preview.getByRole('heading', { name: '안녕하세요, 코코!' })).toBeVisible({
    timeout: 15_000,
  });
  const coldWallMs = Date.now() - coldStart;

  // Run again in the same shell: esbuild-wasm is warm. Wait for the second bundle, not just the
  // already-visible preview.
  const warmStart = Date.now();
  await tryIt.getByRole('button', { name: /실행/ }).click();
  await expect
    .poll(
      async () =>
        page.evaluate(
          () =>
            (
              (globalThis as { __proginoneRunnerBundles?: unknown[] }).__proginoneRunnerBundles ??
              []
            ).length,
        ),
      { timeout: 15_000 },
    )
    .toBeGreaterThanOrEqual(2);
  const warmWallMs = Date.now() - warmStart;
  const bundles = await page.evaluate(
    () => (globalThis as { __proginoneRunnerBundles?: unknown[] }).__proginoneRunnerBundles ?? [],
  );
  console.log(
    'REACT_BUNDLES',
    JSON.stringify({ coldWallMs, warmWallMs, bundles, external, cspViolations }, null, 2),
  );
  expect(bundles.length).toBeGreaterThanOrEqual(2);
  expect(external).toEqual([]);
  expect(cspViolations).toEqual([]);

  // Then check it: the hidden grading run uses the same sandbox (cold esbuild-wasm shell).
  const confirm = tryIt.getByRole('button', { name: '확인' });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(tryIt.getByText(/잘했어요/)).toBeVisible({ timeout: 30_000 });
});

test('finishes a React practice set through the UI', async ({ page, request }) => {
  const setId = await newLessonSet(page, request, LESSON_ID);
  const items = await setItems(page, request, setId);
  expect(items).toHaveLength(4);

  for (let index = 0; index < items.length; index++) {
    const exerciseId = items[index]?.exerciseId ?? '';
    const solution = SOLUTIONS[exerciseId];
    expect(solution, exerciseId).toBeDefined();

    await page.goto(`${LESSON}?mode=practice&set=${setId}&i=${index + 1}`);
    await expect(page.getByRole('heading', { name: `문제 ${index + 1} / 4` })).toBeVisible();
    await page.getByRole('button', { name: 'src/App.jsx' }).click();
    await replaceEditor(page, page.locator('.practice-page'), solution ?? '');
    await page.getByRole('button', { name: /확실해요/ }).click();
    await expect(page.getByRole('heading', { name: '정답이에요.' })).toBeVisible({
      timeout: 30_000,
    });
    if (index < items.length - 1) {
      await page.getByRole('button', { name: '다음 문제' }).click();
    }
  }

  await expect(page.getByText(/푼 문제\s*4\s*\/\s*4/)).toBeVisible();
});

import { expect, test, type Page } from '@playwright/test';
import { newLessonSet, practiceSetItems } from './practice-api.ts';

const LESSON_ID = 'next-app.routing.routing';
const LESSON = `/learn/${LESSON_ID}`;
const HOME = 'next-app.routing.routing.home-page';

const HOME_PAGE = `export default function Page() {
  return (
    <h1>홈</h1>
  );
}
`;

async function replaceEditor(page: Page, scope: ReturnType<Page['locator']>, code: string) {
  const editor = scope.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('runs a Next.js TryIt through the async server route', async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByRole('heading', { level: 1, name: 'App Router 라우팅' })).toBeVisible();

  const tryIt = page.locator('.lesson-try');
  await tryIt.getByRole('button', { name: 'src/app/page.jsx' }).click();
  await replaceEditor(page, tryIt, HOME_PAGE);

  await tryIt.getByRole('button', { name: /실행/ }).click();
  await expect(tryIt.getByText('실행을 마쳤어요.')).toBeVisible({ timeout: 30_000 });
  await expect(tryIt.getByRole('list', { name: 'HTTP 응답' })).toContainText('200');

  await tryIt.getByRole('button', { name: '확인' }).click();
  await expect(tryIt.getByText(/잘했어요/)).toBeVisible({ timeout: 30_000 });
});

test('grades a Next.js practice item on the server', async ({ page, request }) => {
  const setId = await newLessonSet(page, request, LESSON_ID);
  const items = await practiceSetItems(page, request, setId);
  const index = items.findIndex((item) => item.exerciseId === HOME);
  expect(index).toBeGreaterThanOrEqual(0);

  await page.goto(`${LESSON}?mode=practice&set=${setId}&i=${index + 1}`);
  await expect(
    page.getByRole('heading', { name: `문제 ${index + 1} / ${items.length}` }),
  ).toBeVisible();

  const scope = page.locator('.practice-page');
  await scope.getByRole('button', { name: 'src/app/page.jsx' }).click();
  await replaceEditor(page, scope, HOME_PAGE);

  // Preview run: the fake runner returns the project source for `/`.
  await scope.getByRole('button', { name: /실행/ }).click();
  await expect(scope.getByText('GET')).toBeVisible({ timeout: 30_000 });
  await expect(scope.getByText('200')).toBeVisible();

  await scope.getByRole('button', { name: /확실해요/ }).click();
  await expect(page.getByRole('heading', { name: '정답이에요.' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/푼 문제\s*1\s*\/\s*8/)).toBeVisible();
});

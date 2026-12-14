import { expect, test, type Page } from '@playwright/test';
import { LESSON_ID, newLessonSet, practiceSetItems } from './practice-api.ts';

const LESSON = `/learn/${LESSON_ID}`;

/** Replaces the editor content. `insertText` avoids CodeMirror's bracket auto-closing. */
async function replaceCode(page: Page, scope: ReturnType<Page['locator']>, code: string) {
  const editor = scope.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('reads a lesson, answers an inline check, and edits and checks a TryIt', async ({ page }) => {
  await page.goto(LESSON);
  await expect(
    page.getByRole('heading', { level: 1, name: 'ES 모듈로 코드 나누기' }),
  ).toBeVisible();

  const check = page.locator('.lesson-inline-check').first();
  await check.locator('label', { hasText: 'export function add' }).click();
  await check.getByRole('button', { name: /확실해요/ }).click();
  await expect(check.getByRole('heading', { name: '정답이에요.' })).toBeVisible();

  const tryIt = page.locator('.lesson-try');
  await replaceCode(
    page,
    tryIt,
    "function formatPrice(amount) {\n  return amount.toLocaleString('ko-KR') + '원';\n}\n",
  );
  await tryIt.getByRole('button', { name: '확인' }).click();
  await expect(tryIt.getByText(/잘했어요/)).toBeVisible();
});

const MCQ: Record<string, string> = {
  'modern-js.start.es-modules.mcq-export': "import makePrice from './price.js';",
  'modern-js.start.es-modules.mcq-dynamic-import': '모듈의 공개 이름을 담은 Promise',
  'modern-js.start.es-modules.mcq-default': '모듈마다 하나만 둘 수 있고',
};

const FILL: Record<string, string> = {
  'modern-js.start.es-modules.fill-import': '"./price.js"',
  'modern-js.start.es-modules.fill-alias': 'sum',
};

const PREDICT: Record<string, string> = {
  'modern-js.start.es-modules.predict-destructure': '4500원',
};

const CODE: Record<string, string> = {
  'modern-js.start.es-modules.impl-format-price':
    "function formatPrice(amount) {\n  return amount.toLocaleString('ko-KR') + '원';\n}\n",
  'modern-js.start.es-modules.impl-merge':
    'function mergeModules(left, right) {\n  return { ...left, ...right };\n}\n',
  'modern-js.start.es-modules.fix-sum': 'function sum(a, b) {\n  return a + b;\n}\n',
  'modern-js.start.es-modules.find-bug-module-object':
    'function add(a, b) {\n  return a + b;\n}\nconsole.log(add(2, 3));\n',
};

test('finishes a lesson practice set through the UI', async ({ page, request }) => {
  const setId = await newLessonSet(page, request);
  const items = await practiceSetItems(page, request, setId);
  expect(items).toHaveLength(10);

  for (let index = 0; index < items.length; index++) {
    await page.goto(`${LESSON}?mode=practice&set=${setId}&i=${index + 1}`);
    await expect(
      page.getByRole('heading', { name: `문제 ${index + 1} / ${items.length}` }),
    ).toBeVisible();
    const id = items[index]?.exerciseId ?? '';
    if (MCQ[id] !== undefined) {
      await page.getByText(MCQ[id], { exact: false }).click();
    } else if (FILL[id] !== undefined) {
      await page.getByRole('textbox', { name: /빈칸/ }).fill(FILL[id]);
    } else if (PREDICT[id] !== undefined) {
      await page.getByLabel('예상 출력').fill(PREDICT[id]);
    } else {
      expect(CODE[id], id).toBeDefined();
      await replaceCode(page, page.locator('.practice-page'), CODE[id] ?? '');
    }

    await page.getByRole('button', { name: /확실해요/ }).click();
    await expect(page.getByRole('heading', { name: '정답이에요.' })).toBeVisible({
      timeout: 30_000,
    });
    if (index < items.length - 1) {
      await page.getByRole('button', { name: '다음 문제' }).click();
    }
  }

  await expect(page.getByText(/푼 문제\s*10\s*\/\s*10/)).toBeVisible();
});

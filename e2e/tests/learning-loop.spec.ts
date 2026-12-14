import { expect, test, type Page } from '@playwright/test';
import { LESSON_ID, newLessonSet } from './practice-api.ts';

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

test('finishes a lesson practice set through the UI', async ({ page, request }) => {
  const setId = await newLessonSet(page, request);
  await page.goto(`${LESSON}?mode=practice&set=${setId}&i=1`);
  await expect(page.getByRole('heading', { name: '문제 1 / 4' })).toBeVisible();

  for (let index = 0; index < 4; index++) {
    // The next item renders after the previous grade; wait for its submit button and inputs.
    await expect(page.getByRole('button', { name: /확실해요/ })).toBeVisible();
    await page.waitForTimeout(300);
    const body = await page.getByRole('main').innerText();

    if (body.includes('객관식')) {
      await page.getByText("import makePrice from './price.js';").click();
    } else if (await page.getByRole('textbox', { name: /빈칸/ }).count()) {
      await page.getByRole('textbox', { name: /빈칸/ }).fill('"./price.js"');
    } else if (await page.getByLabel('예상 출력').count()) {
      await page.getByLabel('예상 출력').fill('4500원');
    } else {
      await replaceCode(
        page,
        page.locator('.practice-page'),
        "function formatPrice(amount) {\n  return amount.toLocaleString('ko-KR') + '원';\n}\n",
      );
    }

    await page.getByRole('button', { name: /확실해요/ }).click();
    await expect(page.getByRole('heading', { name: '정답이에요.' })).toBeVisible();

    if (index < 3) {
      await page.getByRole('button', { name: '다음 문제' }).click();
    }
  }

  await expect(page.getByText(/푼 문제\s*4\s*\/\s*4/)).toBeVisible();
});

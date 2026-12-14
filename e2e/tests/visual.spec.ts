import { expect, test } from '@playwright/test';
import { LESSON_ID, newLessonSet } from './practice-api.ts';

test('@visual lesson reading screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/learn/${LESSON_ID}`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'ES 모듈로 코드 나누기' }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot('lesson-reading.png', { animations: 'disabled' });
});

test('@visual practice item screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const setId = await newLessonSet(page, request);
  await page.goto(`/learn/${LESSON_ID}?mode=practice&set=${setId}&i=1`);
  await expect(page.getByRole('heading', { name: '문제 1 / 4' })).toBeVisible();
  await expect(page.getByText("import makePrice from './price.js';")).toBeVisible();
  await expect(page).toHaveScreenshot('practice-item.png', { animations: 'disabled' });
});

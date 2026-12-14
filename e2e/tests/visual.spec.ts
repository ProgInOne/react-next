import { expect, test } from '@playwright/test';
import { LESSON_ID, newLessonSet, resetLessonProgress } from './practice-api.ts';

test('@visual lesson reading screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await resetLessonProgress(page, request, LESSON_ID);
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

test('@visual React lesson reading screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await resetLessonProgress(page, request, 'react-core.start.components');
  await page.goto('/learn/react-core.start.components');
  await expect(page.getByRole('heading', { level: 1, name: '컴포넌트와 상태' })).toBeVisible();
  await expect(page).toHaveScreenshot('react-lesson.png', { animations: 'disabled' });
});

test('@visual React practice item screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const setId = await newLessonSet(page, request, 'react-core.start.components');
  await page.goto(`/learn/react-core.start.components?mode=practice&set=${setId}&i=1`);
  await expect(page.getByRole('heading', { name: '문제 1 / 4' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'src/App.jsx' })).toBeVisible();
  await expect(page).toHaveScreenshot('react-practice-item.png', { animations: 'disabled' });
});

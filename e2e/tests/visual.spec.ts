import { expect, test } from '@playwright/test';
import { LESSON_ID, newExtraSet, resetLessonProgress } from './practice-api.ts';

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
  const setId = await newExtraSet(page, request, ['modern-js.start.es-modules.mcq-export']);
  await page.goto(`/review/session/${setId}`);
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
  const setId = await newExtraSet(page, request, ['react-core.start.components.props-greeting']);
  await page.goto(`/review/session/${setId}`);
  await expect(page.getByRole('button', { name: 'src/App.jsx' })).toBeVisible();
  await expect(page).toHaveScreenshot('react-practice-item.png', { animations: 'disabled' });
});

test('@visual Next.js lesson reading screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await resetLessonProgress(page, request, 'next-app.routing.routing');
  await page.goto('/learn/next-app.routing.routing');
  await expect(page.getByRole('heading', { level: 1, name: 'App Router 라우팅' })).toBeVisible();
  await expect(page).toHaveScreenshot('next-lesson.png', { animations: 'disabled' });
});

test('@visual Next.js practice item screen', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const setId = await newExtraSet(page, request, ['next-app.routing.routing.home-page']);
  await page.goto(`/review/session/${setId}`);
  await expect(page.getByRole('button', { name: 'src/app/page.jsx' })).toBeVisible();
  await expect(page).toHaveScreenshot('next-practice-item.png', { animations: 'disabled' });
});

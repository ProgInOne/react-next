import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    serious.map((v) => `${v.id}: ${v.help}`),
    JSON.stringify(serious, null, 2),
  ).toEqual([]);
}

test('the lesson reading screen has no serious or critical axe violations', async ({ page }) => {
  await page.goto('/learn/modern-js.start.es-modules');
  await expect(
    page.getByRole('heading', { level: 1, name: 'ES 모듈로 코드 나누기' }),
  ).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('the React lesson reading screen has no serious or critical axe violations', async ({
  page,
}) => {
  await page.goto('/learn/react-core.start.components');
  await expect(page.getByRole('heading', { level: 1, name: '컴포넌트와 상태' })).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('the Next.js lesson reading screen has no serious or critical axe violations', async ({
  page,
}) => {
  await page.goto('/learn/next-app.routing.routing');
  await expect(page.getByRole('heading', { level: 1, name: 'App Router 라우팅' })).toBeVisible();
  await expectNoSeriousViolations(page);
});

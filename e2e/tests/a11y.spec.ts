import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the lesson reading screen has no serious or critical axe violations', async ({ page }) => {
  await page.goto('/learn/modern-js.start.es-modules');
  await expect(
    page.getByRole('heading', { level: 1, name: 'ES 모듈로 코드 나누기' }),
  ).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    serious.map((v) => `${v.id}: ${v.help}`),
    JSON.stringify(serious, null, 2),
  ).toEqual([]);
});

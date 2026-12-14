import { expect, test as setup, type APIRequestContext, type Page } from '@playwright/test';

/** PATCHes the learner of the server `page` is on, with the token from its page. */
async function patch(page: Page, request: APIRequestContext, path: string, data: object) {
  const token = await page.locator('meta[name="proginone-token"]').getAttribute('content');
  const res = await request.patch(new URL(`/api/v1${path}`, page.url()).href, {
    headers: { 'x-proginone-token': token ?? '' },
    data,
  });
  expect(res.ok()).toBe(true);
  return (await res.json()) as unknown;
}

// The E2E learner has finished onboarding, so the specs open the lesson and dashboard directly.
setup('learner finished onboarding with the light theme', async ({ page, request }) => {
  await page.goto('/settings/appearance');
  expect(await patch(page, request, '/learner', { onboarded: true })).toMatchObject({
    needsOnboarding: false,
  });
  await patch(page, request, '/settings', { theme: 'light' });
});

import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const LESSON_ID = 'modern-js.start.es-modules';

/**
 * Creates a fresh lesson practice set through the API and returns its id. The lesson screen
 * resumes an active set by default, so specs that need item 1 create their own set instead of
 * depending on what another spec left behind.
 */
export async function newLessonSet(page: Page, request: APIRequestContext): Promise<string> {
  if (!/^https?:/.test(page.url())) await page.goto('/settings/appearance');
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const base = new URL(page.url()).origin;
  const res = await request.post(`${base}/api/v1/practice-sets`, {
    headers: { 'x-proginone-token': token },
    data: { kind: 'lesson', lessonId: LESSON_ID },
  });
  expect(res.ok(), `${res.url()} → ${String(res.status())} ${await res.text()}`).toBe(true);
  const set = (await res.json()) as { id: string };
  return set.id;
}

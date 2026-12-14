import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const LESSON_ID = 'modern-js.start.es-modules';

/**
 * Creates a fresh lesson practice set through the API and returns its id. The lesson screen
 * resumes an active set by default, so specs that need item 1 create their own set instead of
 * depending on what another spec left behind.
 */
/** Resets a lesson's reading progress, so a visual test starts at step 1. */
export async function resetLessonProgress(
  page: Page,
  request: APIRequestContext,
  lessonId: string,
): Promise<void> {
  if (!/^https?:/.test(page.url())) await page.goto('/settings/appearance');
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const base = new URL(page.url()).origin;
  const res = await request.post(
    `${base}/api/v1/lessons/${encodeURIComponent(lessonId)}/progress`,
    {
      headers: { 'x-proginone-token': token },
      data: { readProgress: 0, lastSectionId: null },
    },
  );
  expect(res.ok(), `${res.url()} → ${String(res.status())} ${await res.text()}`).toBe(true);
}

export interface PracticeSetItem {
  exerciseId: string;
}

/** Items of a practice set, in serving order. */
export async function practiceSetItems(
  page: Page,
  request: APIRequestContext,
  setId: string,
): Promise<PracticeSetItem[]> {
  if (!/^https?:/.test(page.url())) await page.goto('/settings/appearance');
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const base = new URL(page.url()).origin;
  const res = await request.get(`${base}/api/v1/practice-sets/${setId}`, {
    headers: { 'x-proginone-token': token },
  });
  expect(res.ok(), `${res.url()} → ${String(res.status())} ${await res.text()}`).toBe(true);
  const set = (await res.json()) as { items: PracticeSetItem[] };
  return set.items;
}

/** A one-item extra set, for deterministic visual screenshots. */
export async function newExtraSet(
  page: Page,
  request: APIRequestContext,
  exerciseIds: string[],
): Promise<string> {
  if (!/^https?:/.test(page.url())) await page.goto('/settings/appearance');
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const base = new URL(page.url()).origin;
  const res = await request.post(`${base}/api/v1/practice-sets`, {
    headers: { 'x-proginone-token': token },
    data: { kind: 'extra', exerciseIds },
  });
  expect(res.ok(), `${res.url()} → ${String(res.status())} ${await res.text()}`).toBe(true);
  return ((await res.json()) as { id: string }).id;
}

export async function newLessonSet(
  page: Page,
  request: APIRequestContext,
  lessonId = LESSON_ID,
): Promise<string> {
  if (!/^https?:/.test(page.url())) await page.goto('/settings/appearance');
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const base = new URL(page.url()).origin;
  const res = await request.post(`${base}/api/v1/practice-sets`, {
    headers: { 'x-proginone-token': token },
    data: { kind: 'lesson', lessonId },
  });
  expect(res.ok(), `${res.url()} → ${String(res.status())} ${await res.text()}`).toBe(true);
  const set = (await res.json()) as { id: string };
  return set.id;
}

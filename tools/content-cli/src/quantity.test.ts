import type { CourseSource } from '@proginone/content-schema';
import { describe, expect, it } from 'vitest';
import { categoryOf, reactNextQuantity } from './quantity.ts';

const course = (language: string) => ({ language }) as unknown as CourseSource;

describe('categoryOf', () => {
  it('maps types to the PRD categories and L4+ implementation/debugging to 응용', () => {
    expect(categoryOf({ type: 'mcq_multi', difficulty: 5 })).toBe('concept');
    expect(categoryOf({ type: 'find_bug_line', difficulty: 4 })).toBe('code');
    expect(categoryOf({ type: 'fix_bug', difficulty: 3 })).toBe('debug');
    expect(categoryOf({ type: 'fix_bug', difficulty: 4 })).toBe('apply');
    expect(categoryOf({ type: 'web_task', difficulty: 2 })).toBe('implement');
    expect(categoryOf({ type: 'web_task', difficulty: 5 })).toBe('apply');
    expect(categoryOf({ type: 'explain_code', difficulty: 2 })).toBeNull();
  });

  it('counts a web_task with a buggy starter page as 디버깅', () => {
    const web = (spec: Record<string, unknown>, difficulty = 3) => ({
      type: 'web_task',
      difficulty,
      spec,
    });
    expect(categoryOf(web({ focus: 'dom', debugging: true }))).toBe('debug');
    expect(categoryOf(web({ focus: 'dom', debugging: true }, 4))).toBe('apply');
    expect(categoryOf(web({ focus: 'dom', debugging: false }))).toBe('implement');
    expect(categoryOf(web({ focus: 'dom' }))).toBe('implement');
    expect(
      categoryOf({ type: 'implement_function', difficulty: 2, spec: { debugging: true } }),
    ).toBe('implement');
  });
});

describe('reactNextQuantity (Phase 0)', () => {
  it('keeps every quantity rule a warning until Phase 2', () => {
    expect(new Set(Object.values(reactNextQuantity.levels['js'] ?? {}))).toEqual(
      new Set(['warning']),
    );
  });

  it('treats every course as the JavaScript family', () => {
    expect(reactNextQuantity.familyOf(course('javascript'))).toBe('js');
    expect(reactNextQuantity.familyOf(course('react'))).toBe('js');
    expect(reactNextQuantity.familyLabel('js')).toBe('JavaScript');
  });

  it('uses the provisional Phase 0 unit and concept numbers', () => {
    expect(reactNextQuantity.unitRanges['js']?.core).toEqual({ min: 4, max: 8 });
    expect(reactNextQuantity.conceptMinimums['js']?.standard).toBe(1);
    expect(reactNextQuantity.categoryTargets['js']?.apply).toEqual({ min: 0, max: 1 });
  });

  it('does not require an assessment item range or type diversity in Phase 0', () => {
    expect(reactNextQuantity.assessmentRange?.(course('javascript'))).toBeNull();
    expect(reactNextQuantity.exemptFromDiversity?.(course('javascript'))).toBe(true);
  });
});

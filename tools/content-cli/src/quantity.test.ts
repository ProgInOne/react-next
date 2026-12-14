import type { CourseSource } from '@proginone/content-schema';
import { ASSESSMENT_ITEM_RANGE } from '@proginone/content-kit';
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
    expect(categoryOf(web({ focus: 'react', debugging: true }))).toBe('debug');
    expect(categoryOf(web({ focus: 'react', debugging: true }, 4))).toBe('apply');
    expect(categoryOf(web({ focus: 'react', debugging: false }))).toBe('implement');
    expect(categoryOf(web({ focus: 'react' }))).toBe('implement');
    expect(
      categoryOf({ type: 'implement_function', difficulty: 2, spec: { debugging: true } }),
    ).toBe('implement');
  });
});

describe('reactNextQuantity (Phase 2~4 targets)', () => {
  it('blocks JavaScript and React shortfalls, keeps over-count and assessment coverage warnings', () => {
    for (const family of ['js', 'react', 'next'] as const) {
      expect(reactNextQuantity.levels[family]).toMatchObject({
        'unit-count': 'error',
        'unit-count-over': 'warning',
        'concept-min': 'error',
        'type-mix': 'error',
        'type-diversity': 'error',
        'assessment-coverage': 'warning',
      });
    }
  });

  it('groups JavaScript and React courses apart', () => {
    expect(reactNextQuantity.familyOf(course('javascript'))).toBe('js');
    expect(reactNextQuantity.familyOf(course('react'))).toBe('react');
    expect(reactNextQuantity.familyOf(course('next'))).toBe('next');
    expect(reactNextQuantity.familyLabel('js')).toBe('JavaScript');
    expect(reactNextQuantity.familyLabel('react')).toBe('React');
    expect(reactNextQuantity.familyLabel('next')).toBe('Next.js');
  });

  it('uses the product unit and concept targets', () => {
    expect(reactNextQuantity.unitRanges['js']?.core).toEqual({ min: 20, max: 30 });
    expect(reactNextQuantity.unitRanges['js']?.standard).toEqual({ min: 10, max: 20 });
    expect(reactNextQuantity.unitRanges['react']?.standard).toEqual({ min: 8, max: 12 });
    expect(reactNextQuantity.unitRanges['next']?.standard).toEqual({ min: 8, max: 12 });
    expect(reactNextQuantity.conceptMinimums['js']?.standard).toBe(4);
    expect(reactNextQuantity.conceptMinimums['react']?.standard).toBe(2);
    expect(reactNextQuantity.conceptMinimums['next']?.standard).toBe(2);
  });

  it('uses the JavaScript and React category targets', () => {
    expect(reactNextQuantity.categoryTargets['js']?.apply).toEqual({ min: 0.1, max: 0.1 });
    expect(reactNextQuantity.categoryTargets['react']?.implement).toEqual({
      min: 0.5,
      max: 0.5,
    });
    expect(reactNextQuantity.categoryTargets['next']?.implement).toEqual({
      min: 0.5,
      max: 0.5,
    });
  });

  it('advises an assessment range for JavaScript only and does not exempt diversity', () => {
    expect(reactNextQuantity.assessmentRange?.(course('javascript'))).toEqual(
      ASSESSMENT_ITEM_RANGE,
    );
    expect(reactNextQuantity.assessmentRange?.(course('react'))).toBeNull();
    expect(reactNextQuantity.assessmentRange?.(course('next'))).toBeNull();
    expect(reactNextQuantity.exemptFromDiversity?.(course('next'))).toBe(false);
  });
});

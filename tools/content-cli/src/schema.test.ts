import { describe, expect, it } from 'vitest';
import { docUrlOf, reactNextConceptSchema, reactNextCourseSchema } from './schema.ts';

describe('React Next language kit schemas', () => {
  const course = {
    id: 'modern-js',
    title: '모던 JavaScript',
    summary: 's',
    language: 'javascript',
    level: 'basic',
    objectives: ['o'],
    modules: ['start'],
  };
  const concept = {
    id: 'javascript.modules.esm',
    title: 'ES 모듈',
    importance: 'standard',
    summary: 's',
  };

  it('serves JavaScript courses in Phase 0', () => {
    expect(reactNextCourseSchema.safeParse(course).success).toBe(true);
    expect(reactNextCourseSchema.safeParse({ ...course, language: 'go' }).success).toBe(false);
    expect(reactNextCourseSchema.safeParse({ ...course, language: 'react' }).success).toBe(true);
    expect(reactNextCourseSchema.safeParse({ ...course, language: 'next' }).success).toBe(true);
  });

  it('adds the MDN path and builds the reference URL from it', () => {
    const c = reactNextConceptSchema.parse({
      ...concept,
      mdn: 'Web/JavaScript/Reference/Statements/return',
    });
    expect(docUrlOf(c)).toBe(
      'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Statements/return',
    );
    expect(docUrlOf(reactNextConceptSchema.parse(concept))).toBeNull();
    expect(
      reactNextConceptSchema.safeParse({ ...concept, mdn: 'https://example.com' }).success,
    ).toBe(false);
  });
});

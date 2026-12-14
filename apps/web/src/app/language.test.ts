import { describe, expect, it } from 'vitest';
import { codeLanguageKey, fenceKey, REACT_NEXT_WEB_LANGUAGE } from './language.ts';

describe('REACT_NEXT_WEB_LANGUAGE', () => {
  it('runs code in the browser in Phase 0', () => {
    expect(REACT_NEXT_WEB_LANGUAGE.run.kind).toBe('client');
  });

  it('uses the copied JavaScript renderers for code exercise types', () => {
    expect(REACT_NEXT_WEB_LANGUAGE.exercises.codeTypes.has('implement_function')).toBe(true);
    expect(REACT_NEXT_WEB_LANGUAGE.exercises.codeTypes.has('web_task')).toBe(true);
  });

  it('highlights JavaScript course snippets and fences', () => {
    expect(codeLanguageKey('javascript', 'console.log(1)')).toBe('js');
    expect(fenceKey('javascript')).toBe('js');
    expect(fenceKey('tsx')).toBeNull();
  });

  it('labels the modern JavaScript course language', () => {
    expect(REACT_NEXT_WEB_LANGUAGE.codeLanguage.courseLabels['javascript']).toBe('JavaScript');
  });
});

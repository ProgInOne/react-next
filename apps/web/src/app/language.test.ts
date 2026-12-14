import { runOf } from '@proginone/web-kit/language';
import { describe, expect, it } from 'vitest';
import { codeLanguageKey, fenceKey, REACT_NEXT_WEB_LANGUAGE } from './language.ts';

describe('REACT_NEXT_WEB_LANGUAGE', () => {
  it('runs code in the browser in Phase 0', () => {
    expect(runOf(REACT_NEXT_WEB_LANGUAGE.run, 'web_task', {}).kind).toBe('client');
  });

  it('uses the copied JavaScript renderers for code exercise types', () => {
    expect(REACT_NEXT_WEB_LANGUAGE.exercises.codeTypes.has('implement_function')).toBe(true);
    expect(REACT_NEXT_WEB_LANGUAGE.exercises.codeTypes.has('web_task')).toBe(true);
  });

  it('highlights JavaScript and React course snippets and fences', () => {
    expect(codeLanguageKey('javascript', 'console.log(1)')).toBe('js');
    expect(codeLanguageKey('react', 'function App() { return <p />; }')).toBe('jsx');
    expect(fenceKey('javascript')).toBe('js');
    expect(fenceKey('jsx')).toBe('jsx');
    expect(fenceKey('python')).toBeNull();
  });

  it('labels the modern JavaScript course language', () => {
    expect(REACT_NEXT_WEB_LANGUAGE.codeLanguage.courseLabels['javascript']).toBe('JavaScript');
  });
});

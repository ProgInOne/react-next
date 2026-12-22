import { runOf } from '@proginone/web-kit/language';
import { describe, expect, it } from 'vitest';
import {
  codeLanguageKey,
  fenceKey,
  REACT_NEXT_WEB_EXTENSIONS,
  REACT_NEXT_WEB_LANGUAGE,
} from './language.ts';

describe('REACT_NEXT_WEB_LANGUAGE', () => {
  it('resolves browser runs for React and server runs for Next web tasks', () => {
    expect(runOf(REACT_NEXT_WEB_LANGUAGE.run, 'web_task', { focus: 'react' }).kind).toBe('client');
    const next = runOf(REACT_NEXT_WEB_LANGUAGE.run, 'web_task', { focus: 'next' });
    expect(next.kind).toBe('server');
    expect('useItemRuntime' in next && typeof next.useItemRuntime).toBe('function');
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

  it('adds the mock exam item to the app menu', () => {
    expect(REACT_NEXT_WEB_EXTENSIONS.navItems).toEqual([{ to: '/mock-exams', label: '모의고사' }]);
  });
});

import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/render-app.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset['theme'];
});

describe('header navigation', () => {
  it('shows the mock exam link after review with the app menu extension', async () => {
    renderApp('/', () => ({ body: { theme: 'system' } }));
    const nav = await screen.findByRole('navigation', { name: '주 메뉴' });
    const mockExam = within(nav).getByRole('link', { name: '모의고사' });
    const review = within(nav).getByRole('link', { name: /^복습/ });
    expect(mockExam).toHaveAttribute('href', '/mock-exams');
    const links = within(nav).getAllByRole('link');
    expect(links.indexOf(mockExam)).toBeGreaterThan(links.indexOf(review));
  });
});

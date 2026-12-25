import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';

const routes = [
  '/',
  '/breathing',
  '/stop-loss',
  '/evidence',
  '/timeline',
  '/report',
  '/next-steps',
  '/progress',
  '/family',
  '/privacy',
  '/prevention',
  '/support',
];

describe('shared app shell', () => {
  it.each(routes)('shows the disclaimer at %s', (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="*" element={<p>Route content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('note')).toHaveTextContent('不承诺追回');
  });
});

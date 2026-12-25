import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import { BreathingPage } from './BreathingPage';

function renderBreathing() {
  return render(
    <MemoryRouter initialEntries={['/breathing']}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/breathing" element={<BreathingPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe('breathing page', () => {
  it('moves through the 4-4-6 phases and completes five rounds', () => {
    vi.useFakeTimers();
    renderBreathing();
    fireEvent.click(screen.getByRole('button', { name: '开始呼吸' }));

    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText(/轻轻停住/)).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(4000));
    expect(screen.getByText(/慢慢呼出来/)).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(62_000));
    expect(screen.getByText(/完成 5 轮/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '返回首页' })).toHaveAttribute('href', '/');
  });

  it('pauses the timer without advancing the phase', () => {
    vi.useFakeTimers();
    renderBreathing();
    fireEvent.click(screen.getByRole('button', { name: '开始呼吸' }));
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));

    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText(/慢慢吸气 · 3 秒/)).toBeInTheDocument();
  });

  it('links to sourced support without interrupting the breathing exercise', () => {
    renderBreathing();
    expect(screen.getByRole('link', { name: '需要心理或法律支持' })).toHaveAttribute('href', '/support');
  });
});

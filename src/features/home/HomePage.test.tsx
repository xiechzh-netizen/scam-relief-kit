import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppShell } from '../../app/AppShell';
import { HomePage } from './HomePage';

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<HomePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('home page', () => {
  it('shows the three immediate actions and the stop-transfer warning', () => {
    renderHome();

    expect(screen.getByRole('heading', { name: /先别慌/ })).toBeInTheDocument();
    expect(screen.getByText('不要再转任何一笔——包括贷款、借钱。')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /先稳住/ })).toHaveAttribute('href', '/breathing');
    expect(screen.getByRole('link', { name: /马上止损/ })).toHaveAttribute('href', '/stop-loss');
    expect(screen.getByRole('link', { name: /留下证据/ })).toHaveAttribute('href', '/evidence');
    expect(screen.getByRole('link', { name: '我需要心理或法律支持' })).toHaveAttribute('href', '/support');
  });

  it('offers the required hotlines and warns about paid recovery scams', () => {
    renderHome();

    expect(screen.getByRole('link', { name: /110.*报警/ })).toHaveAttribute('href', 'tel:110');
    expect(screen.getByRole('link', { name: /96110.*反诈预警劝阻/ })).toHaveAttribute('href', 'tel:96110');
    expect(screen.getByRole('link', { name: /12321.*12321举报平台/ })).toHaveAttribute('href', 'https://www.12321.cn/');
    expect(screen.getByText(/先收费.*都是诈骗/)).toBeInTheDocument();
  });

  it('shows the disclaimer in the shared app shell', () => {
    renderHome();

    expect(screen.getByRole('note')).toHaveTextContent('不承诺追回');
  });
});

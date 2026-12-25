import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PreventionPage } from './PreventionPage';

describe('prevention page', () => {
  it('shows four hard-stop signals, eight questions, and a clear risk rule', () => {
    render(<PreventionPage />);

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getAllByRole('group')).toHaveLength(8);
    expect(screen.getByText(/只要任一题选“是”/)).toBeInTheDocument();

    fireEvent.click(screen.getAllByLabelText('是')[0]);
    expect(screen.getByRole('status')).toHaveTextContent(/先停止转账和操作/);
  });

  it('does not claim safety when every answer is no', () => {
    render(<PreventionPage />);
    for (const answer of screen.getAllByLabelText('否')) fireEvent.click(answer);

    expect(screen.getByRole('status')).toHaveTextContent(/不代表安全/);
  });

  it('shows the case fallback and graceful message when local speech is unavailable', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    render(<PreventionPage />);

    expect(screen.getByText('暂无可靠案例，只给你步骤')).toBeInTheDocument();
    expect(screen.getByText(/当前浏览器不支持本机语音朗读/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '开始朗读' })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('starts, pauses, resumes, and restarts only after the user selects a control', () => {
    const speak = vi.fn();
    const pause = vi.fn();
    const resume = vi.fn();
    const cancel = vi.fn();
    class MockUtterance {
      lang = '';
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(readonly text: string) {}
    }
    vi.stubGlobal('speechSynthesis', { speak, pause, resume, cancel });
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    const view = render(<PreventionPage />);

    expect(speak).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '开始朗读' }));
    expect(speak).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: '暂停朗读' }));
    expect(pause).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: '继续朗读' }));
    expect(resume).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: '重新开始' }));
    expect(cancel).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledTimes(2);
    view.unmount();
    vi.unstubAllGlobals();
  });
});

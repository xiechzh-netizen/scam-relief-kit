import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { supportContacts } from '../../data/hotlines';
import { SupportPage } from './SupportPage';

describe('support page', () => {
  it('shows urgent safety guidance and sourced official support channels', () => {
    render(<SupportPage />);

    expect(screen.getByText(/如果你或他人正面临立即的人身危险/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /110/ })).toHaveAttribute('href', 'tel:110');
    expect(screen.getByRole('link', { name: /120/ })).toHaveAttribute('href', 'tel:120');
    expect(screen.getByRole('link', { name: '12356' })).toHaveAttribute('href', 'tel:12356');
    expect(screen.getByRole('link', { name: '12348' })).toHaveAttribute('href', 'https://www.12348.gov.cn/');

    for (const contact of supportContacts) {
      expect(contact.sourceName).not.toBe('');
      expect(contact.sourceUrl).toMatch(/^https:\/\//);
      expect(contact.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(screen.getByText(/不提供个案法律结论/)).toBeInTheDocument();
  });

  it('keeps the message draft user-controlled and copies only after explicit action', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<SupportPage />);

    const draft = screen.getByRole('textbox', { name: '给可信任的人的求助草稿' });
    fireEvent.change(draft, { target: { value: '请陪我通过官方渠道处理。' } });
    expect(writeText).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '复制求助草稿' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('请陪我通过官方渠道处理。'));
    expect(screen.getByRole('status')).toHaveTextContent('已复制');
    vi.unstubAllGlobals();
  });
});

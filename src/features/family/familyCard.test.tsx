import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FamilyCardPage } from './FamilyCardPage';

describe('family card page', () => {
  it('keeps the callback number temporary and includes no other user records', () => {
    const firstRender = render(<FamilyCardPage />);
    fireEvent.change(screen.getByLabelText('回拨号码（可选，不保存）'), {
      target: { value: '13800138000' },
    });
    expect(screen.getByRole('region', { name: '家人卡预览' })).toHaveTextContent('13800138000');
    expect(screen.getByRole('region', { name: '家人卡预览' })).not.toHaveTextContent('身份证');
    expect(screen.getByText(/关闭或刷新本页后号码会清空/)).toBeInTheDocument();

    firstRender.unmount();
    render(<FamilyCardPage />);
    expect(screen.getByLabelText('回拨号码（可选，不保存）')).toHaveValue('');
    expect(screen.queryByText('13800138000')).not.toBeInTheDocument();
  });

  it('uses only user-initiated copy and reports clipboard failures', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('clipboard unavailable'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<FamilyCardPage />);

    fireEvent.click(screen.getByRole('button', { name: '复制家人卡内容' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('无法自动复制'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('请不要再转账'));
    vi.unstubAllGlobals();
  });
});

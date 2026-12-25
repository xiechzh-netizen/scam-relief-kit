import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db/schema';
import { StopLossPage } from './StopLossPage';

describe('stop-loss page', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
    vi.unstubAllGlobals();
  });

  it('saves completed steps locally and restores them after remount', async () => {
    const firstRender = render(<StopLossPage />);
    const policeStep = await screen.findByRole('checkbox', { name: '完成：1. 立即报警' });
    await waitFor(() => expect(policeStep).toBeEnabled());
    fireEvent.click(policeStep);

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('进度已保存在这台设备。'));
    expect(policeStep).toBeChecked();

    firstRender.unmount();
    render(<StopLossPage />);
    const restoredPoliceStep = screen.getByRole('checkbox', { name: '完成：1. 立即报警' });
    await waitFor(() => expect(restoredPoliceStep).toBeEnabled());
    expect(restoredPoliceStep).toBeChecked();
  });

  it('shows bank-safe instructions and a copyable call script', async () => {
    render(<StopLossPage />);

    expect(await screen.findByText('看卡背面')).toBeInTheDocument();
    expect(screen.getByText(/不要使用搜索广告或陌生人提供的号码/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '复制联系话术' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '拨打 110' })).toHaveAttribute('href', 'tel:110');
  });

  it('copies the bank call script and reports clipboard failure', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<StopLossPage />);

    fireEvent.click(await screen.findByRole('button', { name: '复制联系话术' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('联系话术已复制。'));
    expect(writeText).toHaveBeenCalledWith(
      '您好，我怀疑遭遇电信网络诈骗，刚发生一笔转账。请帮我核查是否还能采取止付或账户保护措施，并告知需要准备哪些材料。',
    );

    const failedWriteText = vi.fn().mockRejectedValue(new Error('clipboard unavailable'));
    vi.stubGlobal('navigator', { clipboard: { writeText: failedWriteText } });
    fireEvent.click(screen.getByRole('button', { name: '复制联系话术' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('无法自动复制'));
  });
});

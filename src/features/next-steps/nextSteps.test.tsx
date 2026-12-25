import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/schema';
import { NextStepsPage } from './NextStepsPage';

describe('next steps page', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
  });

  it('persists completion and due date locally across remounts', async () => {
    const firstRender = render(<NextStepsPage />);
    const stopTransfer = await screen.findByRole('checkbox', { name: '完成：停止继续转账' });
    fireEvent.click(stopTransfer);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('已保存在这台设备'));

    fireEvent.change(screen.getByLabelText('停止继续转账：计划日期'), {
      target: { value: '2026-12-30' },
    });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('已保存在这台设备'));

    firstRender.unmount();
    render(<NextStepsPage />);
    expect(await screen.findByRole('checkbox', { name: '完成：停止继续转账' })).toBeChecked();
    expect(screen.getByLabelText('停止继续转账：计划日期')).toHaveValue('2026-12-30');
  });

  it('shows the same checklist in helper mode without adding case details', async () => {
    render(<NextStepsPage />);
    await screen.findByRole('checkbox', { name: '完成：停止继续转账' });
    fireEvent.click(screen.getByRole('button', { name: '帮我办（仅本机显示）' }));

    expect(screen.getByRole('heading', { name: '帮我办清单' })).toBeInTheDocument();
    expect(screen.getByText('停止继续转账')).toBeInTheDocument();
    expect(screen.getByText(/不会发送或分享案件记录/)).toBeInTheDocument();
    expect(screen.queryByText(/回执编号/)).not.toBeInTheDocument();
  });
});

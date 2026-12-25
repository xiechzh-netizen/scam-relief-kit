import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db/schema';
import { TimelinePage } from './TimelinePage';
import { formatYuan } from './transactionUtils';

describe('timeline page', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
    vi.unstubAllGlobals();
  });

  it('records transactions and events, associates evidence, updates totals, and deletes explicitly', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true));
    await db.evidenceRecords.add({
      id: 'evidence-1',
      categoryId: 'transfer',
      originalName: 'receipt.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 10,
      collectedAt: '2026-05-01T00:00:00.000Z',
      deviceLabel: '',
      method: 'file-picker',
      note: '',
      sha256: 'a'.repeat(64),
    });
    await db.evidenceFiles.add({ id: 'evidence-1', data: new ArrayBuffer(10) });

    render(<TimelinePage />);
    const transactionForm = screen.getByRole('heading', { name: '记录一笔转账' }).closest('form');
    if (!transactionForm) throw new Error('transaction form was not rendered');
    const transactionFields = within(transactionForm);
    fireEvent.change(transactionFields.getByLabelText('发生时间'), {
      target: { value: '2026-05-01T10:00' },
    });
    fireEvent.change(transactionFields.getByLabelText('金额（人民币元）'), {
      target: { value: '125.30' },
    });
    fireEvent.change(transactionFields.getByLabelText('收款账号（可选）'), {
      target: { value: 'recipient-1' },
    });
    await waitFor(() => expect(transactionFields.getByRole('option', { name: 'receipt.pdf' })).toBeInTheDocument());
    fireEvent.change(transactionFields.getByLabelText('关联证据（可选）'), {
      target: { value: 'evidence-1' },
    });
    fireEvent.click(transactionFields.getByRole('button', { name: '保存转账记录' }));

    await waitFor(() => {
      const summary = screen.getByRole('region', { name: '转账金额合计' });
      expect(within(summary).getByText(formatYuan(12530))).toBeInTheDocument();
    });
    expect(screen.getByText('关联材料：receipt.pdf')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '转出收款方汇总' })).toBeInTheDocument();

    const eventForm = screen.getByRole('heading', { name: '记录一件事' }).closest('form');
    if (!eventForm) throw new Error('event form was not rendered');
    const eventFields = within(eventForm);
    fireEvent.change(eventFields.getByLabelText('发生时间'), {
      target: { value: '2026-04-30T10:00' },
    });
    fireEvent.change(eventFields.getByLabelText('发生了什么'), {
      target: { value: '收到诈骗短信' },
    });
    fireEvent.click(eventFields.getByRole('button', { name: '保存事件' }));
    await waitFor(() => expect(screen.getByText('收到诈骗短信')).toBeInTheDocument());

    const timelineRows = screen.getByRole('list', { name: '时间线' });
    expect(within(timelineRows).getAllByRole('listitem')[0]).toHaveTextContent('转出');
    fireEvent.click(screen.getByRole('button', { name: '删除转账记录' }));
    await waitFor(() => {
      const summary = screen.getByRole('region', { name: '转账金额合计' });
      expect(within(summary).getByText(formatYuan(0))).toBeInTheDocument();
    });
  });
});

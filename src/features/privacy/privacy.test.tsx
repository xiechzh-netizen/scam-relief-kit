import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/schema';
import { PrivacyPage } from './PrivacyPage';

describe('privacy page', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
  });

  it('requires a second confirmation and clears every local table', async () => {
    const evidenceBytes = new Uint8Array([4, 5, 6]);
    await Promise.all([
      db.stopLossRecords.add({ id: 'primary', completedStepIds: ['police'], updatedAt: '2026-12-30T00:00:00.000Z' }),
      db.evidenceConsents.add({ categoryId: 'transfer', granted: true, updatedAt: '2026-12-30T00:00:00.000Z' }),
      db.evidenceRecords.add({
        id: 'evidence-1',
        categoryId: 'transfer',
        originalName: 'receipt.png',
        mimeType: 'image/png',
        sizeBytes: evidenceBytes.byteLength,
        collectedAt: '2026-12-30T00:00:00.000Z',
        deviceLabel: '',
        method: 'file-picker',
        note: '',
        sha256: 'a'.repeat(64),
      }),
      db.evidenceFiles.add({ id: 'evidence-1', data: evidenceBytes.buffer }),
      db.timelineEvents.add({ id: 'event-1', occurredAt: '2026-12-30T00:00:00.000Z', title: '事件', detail: '' }),
      db.transactions.add({
        id: 'transaction-1',
        occurredAt: '2026-12-30T00:00:00.000Z',
        amountFen: 100,
        direction: 'outgoing',
        fromAccount: '',
        toAccount: '',
        toName: '',
        channel: '',
        note: '',
      }),
      db.nextStepRecords.add({ id: 'stop-transfer', completed: true, dueDate: '', updatedAt: '2026-12-30T00:00:00.000Z' }),
      db.progressRecords.add({
        id: 'primary',
        receiptNumber: 'USER-001',
        acceptingUnit: '',
        contactDate: '',
        statusNote: '',
        followUpNotes: '',
        updatedAt: '2026-12-30T00:00:00.000Z',
      }),
      db.auditLog.add({ createdAt: '2026-12-30T00:00:00.000Z', action: 'evidence-imported', targetId: 'evidence-1' }),
    ]);

    render(<PrivacyPage />);
    fireEvent.click(await screen.findByRole('button', { name: '删除全部本机数据' }));
    expect(screen.getByText(/不可撤回/)).toBeInTheDocument();
    expect(await db.evidenceRecords.count()).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: '确认永久删除全部本机数据' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('本机数据已删除'));
    for (const table of db.tables) {
      expect(await table.count()).toBe(0);
    }
  });

  it('revokes an existing evidence category consent locally', async () => {
    await db.evidenceConsents.add({
      categoryId: 'transfer',
      granted: true,
      updatedAt: '2026-12-30T00:00:00.000Z',
    });
    render(<PrivacyPage />);

    fireEvent.click(await screen.findByRole('button', { name: '撤销转账凭证 / 记录采集授权' }));

    await waitFor(async () => {
      expect(await db.evidenceConsents.get('transfer')).toMatchObject({ granted: false });
    });
    expect(screen.getByRole('status')).toHaveTextContent('授权已撤销');
  });
});

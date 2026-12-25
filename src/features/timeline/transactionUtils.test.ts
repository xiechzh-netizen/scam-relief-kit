import { describe, expect, it } from 'vitest';
import type { TransactionRecord } from '../../db/schema';
import { parseLocalDateTime, parseYuanToFen, summarizeTransactions } from './transactionUtils';

describe('transaction calculations', () => {
  it('parses non-negative yuan into exact fen and rejects invalid precision', () => {
    expect(parseYuanToFen('0')).toBe(0);
    expect(parseYuanToFen('12.30')).toBe(1230);
    expect(() => parseYuanToFen('-1')).toThrow('非负数');
    expect(() => parseYuanToFen('1.234')).toThrow('最多保留两位小数');
  });

  it('requires a valid explicit date and stores an ISO timestamp with timezone', () => {
    expect(() => parseLocalDateTime('')).toThrow('请填写发生时间');
    expect(parseLocalDateTime('2026-05-03T09:30')).toMatch(/Z$/);
  });

  it('totals outgoing and returned rows separately and groups outgoing accounts', () => {
    const rows: TransactionRecord[] = [
      {
        id: '1',
        occurredAt: '2026-05-03T09:30:00.000Z',
        amountFen: 1250,
        direction: 'outgoing',
        fromAccount: '',
        toAccount: 'acct-1',
        toName: 'Recipient',
        channel: 'Bank',
        note: '',
      },
      {
        id: '2',
        occurredAt: '2026-05-03T09:31:00.000Z',
        amountFen: 75,
        direction: 'outgoing',
        fromAccount: '',
        toAccount: 'acct-1',
        toName: 'Recipient',
        channel: 'Bank',
        note: '',
      },
      {
        id: '3',
        occurredAt: '2026-05-03T09:32:00.000Z',
        amountFen: 200,
        direction: 'returned',
        fromAccount: '',
        toAccount: 'acct-1',
        toName: 'Recipient',
        channel: 'Bank',
        note: '',
      },
    ];
    expect(summarizeTransactions(rows)).toEqual({
      outgoingFen: 1325,
      returnedFen: 200,
      counterparties: [{ label: 'acct-1', amountFen: 1325 }],
    });
  });
});

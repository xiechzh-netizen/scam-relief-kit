import type { TransactionRecord } from '../../db/schema';

export function parseYuanToFen(value: string): number {
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error('金额请输入非负数，最多保留两位小数。');
  }

  const [yuan, fraction = ''] = normalized.split('.');
  const amountFen = Number(yuan) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(amountFen)) throw new Error('金额超出可记录范围。');
  return amountFen;
}

export function parseLocalDateTime(value: string): string {
  if (!value) throw new Error('请填写发生时间。');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('发生时间格式无效。');
  return date.toISOString();
}

export function formatYuan(amountFen: number): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
  }).format(amountFen / 100);
}

export function summarizeTransactions(transactions: TransactionRecord[]) {
  const outgoingFen = transactions
    .filter(({ direction }) => direction === 'outgoing')
    .reduce((total, { amountFen }) => total + amountFen, 0);
  const returnedFen = transactions
    .filter(({ direction }) => direction === 'returned')
    .reduce((total, { amountFen }) => total + amountFen, 0);
  const counterparties = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.direction !== 'outgoing') continue;
    const label = transaction.toAccount.trim()
      || transaction.toName.trim()
      || '未填写收款方';
    counterparties.set(label, (counterparties.get(label) ?? 0) + transaction.amountFen);
  }

  return {
    outgoingFen,
    returnedFen,
    counterparties: Array.from(counterparties, ([label, amountFen]) => ({ label, amountFen }))
      .sort((left, right) => right.amountFen - left.amountFen),
  };
}

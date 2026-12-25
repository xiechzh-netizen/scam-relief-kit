import { useEffect, useState, type FormEvent } from 'react';
import {
  addTimelineEvent,
  addTransaction,
  deleteTimelineEvent,
  deleteTransaction,
  getEvidenceRecords,
  getTimelineEvents,
  getTransactions,
} from '../../db/repositories';
import type { EvidenceRecord, TimelineEventRecord, TransactionRecord } from '../../db/schema';
import { TransactionForm } from './TransactionForm';
import { formatYuan, parseLocalDateTime, summarizeTransactions } from './transactionUtils';

type TimelineItem =
  | { kind: 'event'; id: string; occurredAt: string; event: TimelineEventRecord }
  | { kind: 'transaction'; id: string; occurredAt: string; transaction: TransactionRecord };

export function TimelinePage() {
  const [events, setEvents] = useState<TimelineEventRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    const [savedEvents, savedTransactions, savedEvidence] = await Promise.all([
      getTimelineEvents(),
      getTransactions(),
      getEvidenceRecords(),
    ]);
    setEvents(savedEvents);
    setTransactions(savedTransactions);
    setEvidence(savedEvidence);
  }

  useEffect(() => {
    let isMounted = true;
    refresh()
      .catch(() => {
        if (isMounted) setError('读取本机时间线失败。请检查浏览器存储权限。');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const summary = summarizeTransactions(transactions);
  const items: TimelineItem[] = [
    ...events.map((event) => ({ kind: 'event' as const, id: event.id, occurredAt: event.occurredAt, event })),
    ...transactions.map((transaction) => ({
      kind: 'transaction' as const,
      id: transaction.id,
      occurredAt: transaction.occurredAt,
      transaction,
    })),
  ].sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt));

  async function saveTransaction(transaction: TransactionRecord) {
    await addTransaction(transaction);
    await refresh();
  }

  async function handleEventSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const evidenceId = String(data.get('evidenceId') ?? '');

    try {
      const title = String(data.get('title') ?? '').trim();
      if (!title) throw new Error('请填写事件内容。');
      await addTimelineEvent({
        id: globalThis.crypto.randomUUID(),
        occurredAt: parseLocalDateTime(String(data.get('occurredAt') ?? '')),
        title,
        detail: String(data.get('detail') ?? '').trim(),
        evidenceId: evidenceId || undefined,
      });
      await refresh();
      form.reset();
      setError('');
      setStatus('事件已保存在本机。');
    } catch (saveError) {
      setStatus('');
      setError(saveError instanceof Error ? saveError.message : '保存事件失败。');
    }
  }

  async function removeItem(kind: TimelineItem['kind'], id: string) {
    if (!globalThis.confirm('确认删除这条本机时间线记录？')) return;
    try {
      if (kind === 'event') await deleteTimelineEvent(id);
      else await deleteTransaction(id);
      await refresh();
      setStatus('记录已从本机删除。');
      setError('');
    } catch {
      setStatus('');
      setError('删除失败；本机记录可能仍然保留。请检查浏览器存储权限。');
    }
  }

  const evidenceLabel = (id?: string) => evidence.find((record) => record.id === id)?.originalName;

  return (
    <section className="page-card timeline-page" aria-labelledby="timeline-title">
      <p className="eyebrow">本人手动记录</p>
      <h1 id="timeline-title">转账时间线</h1>
      <p className="muted">只统计你录入的记录；金额不完整时不会替你补算。数据保存在本机，可随时删除。</p>

      <section className="transaction-summary" aria-label="转账金额合计">
        <p>已记录转出合计 <strong>{formatYuan(summary.outgoingFen)}</strong></p>
        <p>已记录退回合计 <strong>{formatYuan(summary.returnedFen)}</strong></p>
      </section>

      <TransactionForm evidence={evidence} onSave={saveTransaction} />

      <form className="timeline-form" onSubmit={(event) => void handleEventSubmit(event)}>
        <h2>记录一件事</h2>
        <label>
          发生时间
          <input name="occurredAt" type="datetime-local" required />
        </label>
        <label>
          发生了什么
          <input name="title" required maxLength={160} />
        </label>
        <label>
          备注（可选）
          <textarea name="detail" rows={2} />
        </label>
        <label>
          关联证据（可选）
          <select name="evidenceId" defaultValue="">
            <option value="">不关联</option>
            {evidence.map((record) => (
              <option value={record.id} key={record.id}>{record.originalName}</option>
            ))}
          </select>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        {status && <p className="save-status" role="status">{status}</p>}
        <button className="button button-secondary" type="submit">保存事件</button>
      </form>

      {summary.counterparties.length > 0 && (
        <section aria-labelledby="counterparty-title">
          <h2 id="counterparty-title" className="section-title">转出收款方汇总</h2>
          <ul className="counterparty-list">
            {summary.counterparties.map(({ label, amountFen }) => (
              <li key={label}><span>{label}</span><strong>{formatYuan(amountFen)}</strong></li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="timeline-list-title">
        <h2 id="timeline-list-title" className="section-title">时间线</h2>
        {isLoading ? (
          <p className="muted">正在读取本机记录…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : items.length === 0 ? (
          <p className="empty-state">还没有记录。可以先添加一笔转账或一件事件。</p>
        ) : (
          <ol className="timeline-list" aria-label="时间线">
            {items.map((item) => item.kind === 'event' ? (
              <li key={`event-${item.id}`}>
                <time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString()}</time>
                <strong>{item.event.title}</strong>
                {item.event.detail && <p>{item.event.detail}</p>}
                {item.event.evidenceId && <small>关联材料：{evidenceLabel(item.event.evidenceId) ?? '已关联材料'}</small>}
                <button type="button" className="text-button" onClick={() => void removeItem('event', item.id)}>删除事件</button>
              </li>
            ) : (
              <li key={`transaction-${item.id}`}>
                <time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString()}</time>
                <strong>{item.transaction.direction === 'outgoing' ? '转出' : '退回'} · {formatYuan(item.transaction.amountFen)}</strong>
                <p>
                  {item.transaction.toName || '收款户名未填'}
                  {item.transaction.toAccount ? ` · ${item.transaction.toAccount}` : ''}
                  {item.transaction.channel ? ` · ${item.transaction.channel}` : ''}
                </p>
                {item.transaction.evidenceId && <small>关联材料：{evidenceLabel(item.transaction.evidenceId) ?? '已关联材料'}</small>}
                {item.transaction.note && <p>{item.transaction.note}</p>}
                <button type="button" className="text-button" onClick={() => void removeItem('transaction', item.id)}>删除转账记录</button>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  );
}

import { useState, type FormEvent } from 'react';
import type { EvidenceRecord, TransactionRecord } from '../../db/schema';
import { parseLocalDateTime, parseYuanToFen } from './transactionUtils';

type TransactionFormProps = {
  evidence: EvidenceRecord[];
  onSave: (transaction: TransactionRecord) => Promise<void>;
};

export function TransactionForm({ evidence, onSave }: TransactionFormProps) {
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const evidenceId = String(formData.get('evidenceId') ?? '');
      const transaction: TransactionRecord = {
        id: globalThis.crypto.randomUUID(),
        occurredAt: parseLocalDateTime(String(formData.get('occurredAt') ?? '')),
        amountFen: parseYuanToFen(String(formData.get('amount') ?? '')),
        direction: String(formData.get('direction')) === 'returned' ? 'returned' : 'outgoing',
        fromAccount: String(formData.get('fromAccount') ?? '').trim(),
        toAccount: String(formData.get('toAccount') ?? '').trim(),
        toName: String(formData.get('toName') ?? '').trim(),
        channel: String(formData.get('channel') ?? '').trim(),
        evidenceId: evidenceId || undefined,
        note: String(formData.get('note') ?? '').trim(),
      };
      await onSave(transaction);
      form.reset();
      setError('');
      setStatus('转账记录已保存在本机。');
    } catch (saveError) {
      setStatus('');
      setError(saveError instanceof Error ? saveError.message : '保存转账记录失败。');
    }
  }

  return (
    <form className="timeline-form" onSubmit={(event) => void handleSubmit(event)}>
      <h2>记录一笔转账</h2>
      <label>
        方向
        <select name="direction" defaultValue="outgoing">
          <option value="outgoing">转出</option>
          <option value="returned">已退回</option>
        </select>
      </label>
      <label>
        发生时间
        <input name="occurredAt" type="datetime-local" required />
      </label>
      <label>
        金额（人民币元）
        <input name="amount" type="number" min="0" step="0.01" inputMode="decimal" required />
      </label>
      <label>
        转出账户（可选）
        <input name="fromAccount" autoComplete="off" />
      </label>
      <label>
        收款账号（可选）
        <input name="toAccount" autoComplete="off" />
      </label>
      <label>
        收款户名（可选）
        <input name="toName" autoComplete="off" />
      </label>
      <label>
        转账平台（可选）
        <input name="channel" autoComplete="off" />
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
      <label>
        备注（可选）
        <textarea name="note" rows={2} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {status && <p className="save-status" role="status">{status}</p>}
      <button className="button button-primary" type="submit">保存转账记录</button>
    </form>
  );
}

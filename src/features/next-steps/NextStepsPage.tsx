import { useEffect, useState } from 'react';
import { getNextStepRecords, saveNextStepRecord } from '../../db/repositories';
import type { NextStepRecord } from '../../db/schema';

type ActionTemplate = {
  id: string;
  phase: 'D0' | 'D1–D3' | 'D7';
  title: string;
  description: string;
};

const actionItems: ActionTemplate[] = [
  {
    id: 'stop-transfer',
    phase: 'D0',
    title: '停止继续转账',
    description: '拒绝贷款、借钱、解冻费或保证金等追加付款，不再按对方指示操作。',
  },
  {
    id: 'contact-police',
    phase: 'D0',
    title: '联系警方并记录答复',
    description: '通过官方渠道说明经过；记录对方告知的材料要求和后续联系方法。',
  },
  {
    id: 'contact-bank',
    phase: 'D0',
    title: '联系银行或支付平台官方渠道',
    description: '询问是否还有止付或账户保护措施，以及需要准备什么；不保证资金追回。',
  },
  {
    id: 'secure-accounts',
    phase: 'D1–D3',
    title: '保护账户和设备',
    description: '从可信设备修改相关密码、退出陌生登录；异常时联系对应服务商官方渠道。',
  },
  {
    id: 'preserve-evidence',
    phase: 'D1–D3',
    title: '整理原始证据和时间线',
    description: '保留原始聊天、通话、转账记录；记录时间、金额、账号和已采取措施。',
  },
  {
    id: 'submit-materials',
    phase: 'D1–D3',
    title: '按官方要求补充材料',
    description: '逐项核对材料清单；不要把本工具生成的材料当成官方受理凭据。',
  },
  {
    id: 'follow-up',
    phase: 'D7',
    title: '按对方提供的官方方式跟进',
    description: '如需查询，使用已核实的官方联系方式；记录沟通日期和对方原话。',
  },
];

function emptyRecord(id: string): NextStepRecord {
  return { id, completed: false, dueDate: '', updatedAt: '' };
}

export function NextStepsPage() {
  const [records, setRecords] = useState<Record<string, NextStepRecord>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isHelperMode, setIsHelperMode] = useState(false);
  const [savingId, setSavingId] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    getNextStepRecords()
      .then((savedRecords) => {
        if (isMounted) {
          setRecords(Object.fromEntries(savedRecords.map((record) => [record.id, record])));
        }
      })
      .catch(() => {
        if (isMounted) setError('读取本机行动清单失败。请检查浏览器存储权限。');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  async function updateRecord(id: string, patch: Partial<Pick<NextStepRecord, 'completed' | 'dueDate'>>) {
      const savedRecord = records[id];
      const previous = savedRecord ?? emptyRecord(id);
    const next = { ...previous, ...patch };
    setRecords((current) => ({ ...current, [id]: next }));
    setSavingId(id);
    setError('');
    setStatus('');
    try {
      await saveNextStepRecord({
        id: next.id,
        completed: next.completed,
        dueDate: next.dueDate,
      });
      setStatus('行动清单已保存在这台设备；勾选仅代表本人记录。');
    } catch {
      setRecords((current) => {
        if (savedRecord) return { ...current, [id]: savedRecord };
        const { [id]: _removed, ...remaining } = current;
        return remaining;
      });
      setError('保存行动清单失败；本机记录可能未更新。请检查浏览器存储权限。');
    } finally {
      setSavingId('');
    }
  }

  const currentRecords = actionItems.map((item) => records[item.id] ?? emptyRecord(item.id));

  return (
    <section className="page-card next-steps-page" aria-labelledby="next-steps-title">
      <p className="eyebrow">按天推进，不代表官方进度</p>
      <h1 id="next-steps-title">下一步做什么</h1>
      <p className="muted">
        这是可选的个人行动清单。日期和勾选状态只保存在本机，不表示警方、银行或平台已受理或采取措施。
      </p>
      <button
        className="button button-secondary"
        type="button"
        disabled={isLoading || !!error || !!savingId}
        onClick={() => setIsHelperMode((current) => !current)}
      >
        {isHelperMode ? '返回本人填写视图' : '帮我办（仅本机显示）'}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {isLoading ? (
        <p className="muted" role="status">正在读取本机行动清单…</p>
      ) : !error && (
        <>
          {isHelperMode ? (
            <section className="helper-checklist" aria-labelledby="helper-checklist-title">
              <h2 id="helper-checklist-title">帮我办清单</h2>
              <p className="muted">
                只显示同一份行动清单，不含案件信息；不会发送或分享案件记录。
              </p>
              <ol>
                {actionItems.map((item, index) => {
                  const record = currentRecords[index];
                  return (
                    <li key={item.id}>
                      <small>{item.phase}</small>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                      <span>{record.completed ? '本人已勾选完成' : '本人尚未勾选完成'}</span>
                      {record.dueDate && <time dateTime={record.dueDate}>计划日期：{record.dueDate}</time>}
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : (
            <ol className="action-checklist">
              {actionItems.map((item) => {
                const record = records[item.id] ?? emptyRecord(item.id);
                return (
                  <li key={item.id}>
                    <div className="action-checklist-heading">
                      <small>{item.phase}</small>
                      <label className="action-completion">
                        <input
                          type="checkbox"
                          aria-label={`完成：${item.title}`}
                          checked={record.completed}
                          disabled={savingId === item.id}
                          onChange={(event) => void updateRecord(item.id, { completed: event.target.checked })}
                        />
                        <span>本人已完成</span>
                      </label>
                    </div>
                    <h2>{item.title}</h2>
                    <p>{item.description}</p>
                    <label className="action-due-date">
                      {item.title}：计划日期
                      <input
                        type="date"
                        aria-label={`${item.title}：计划日期`}
                        value={record.dueDate}
                        disabled={savingId === item.id}
                        onChange={(event) => void updateRecord(item.id, { dueDate: event.target.value })}
                      />
                    </label>
                  </li>
                );
              })}
            </ol>
          )}
          {status && <p className="save-status" role="status">{status}</p>}
        </>
      )}
    </section>
  );
}

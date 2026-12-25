import { useEffect, useState, type FormEvent } from 'react';
import { getProgressRecord, saveProgressRecord } from '../../db/repositories';
import type { ProgressRecord } from '../../db/schema';

type ProgressValues = Omit<ProgressRecord, 'id' | 'updatedAt'>;

const emptyValues: ProgressValues = {
  receiptNumber: '',
  acceptingUnit: '',
  contactDate: '',
  statusNote: '',
  followUpNotes: '',
};

export function ProgressPage() {
  const [values, setValues] = useState<ProgressValues>(emptyValues);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let isMounted = true;
    getProgressRecord()
      .then((record) => {
        if (isMounted && record) {
          const { id: _id, updatedAt: _updatedAt, ...savedValues } = record;
          setValues(savedValues);
        }
      })
      .catch(() => {
        if (isMounted) setLoadError('读取本机进度记录失败。请检查浏览器存储权限；未显示虚构状态。');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  function updateField(field: keyof ProgressValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setStatus('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    setStatus('');
    try {
      await saveProgressRecord(values);
      setStatus('已保存；仅保存在本机。所有字段均为本人自填，不代表官方查询结果。');
    } catch {
      setError('保存失败；本机进度记录可能未更新。请检查浏览器存储权限。');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="page-card progress-page" aria-labelledby="progress-title">
      <p className="eyebrow">本人手动记录</p>
      <h1 id="progress-title">案件进度（自填）</h1>
      <p className="muted">
        本工具不会查询警方、银行或平台系统。只记录你从官方渠道获得的信息；空白不代表未受理或未处理。
      </p>

      {loadError ? (
        <p className="form-error" role="alert">{loadError}</p>
      ) : isLoading ? (
        <p className="muted" role="status">正在读取本机记录…</p>
      ) : (
        <>
          <form className="timeline-form progress-form" onSubmit={(event) => void handleSubmit(event)}>
            <label>
              回执/接报编号（自填）
              <input
                value={values.receiptNumber}
                maxLength={120}
                autoComplete="off"
                onChange={(event) => updateField('receiptNumber', event.target.value)}
              />
            </label>
            <label>
              受理单位（自填）
              <input
                value={values.acceptingUnit}
                maxLength={160}
                autoComplete="off"
                onChange={(event) => updateField('acceptingUnit', event.target.value)}
              />
            </label>
            <label>
              沟通/报案日期（自填）
              <input
                type="date"
                value={values.contactDate}
                onChange={(event) => updateField('contactDate', event.target.value)}
              />
            </label>
            <label>
              记录的状态原话（自填）
              <input
                value={values.statusNote}
                maxLength={240}
                autoComplete="off"
                onChange={(event) => updateField('statusNote', event.target.value)}
              />
            </label>
            <label>
              后续沟通记录（自填）
              <textarea
                value={values.followUpNotes}
                maxLength={2000}
                rows={4}
                onChange={(event) => updateField('followUpNotes', event.target.value)}
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {status && <p className="save-status" role="status">{status}</p>}
            <button className="button button-primary" type="submit" disabled={isSaving}>
              {isSaving ? '正在保存…' : '保存本机记录'}
            </button>
          </form>

          <section className="progress-summary" aria-labelledby="progress-summary-title">
            <h2 id="progress-summary-title">当前自填记录</h2>
            <dl>
              <div><dt>回执/接报编号（自填）</dt><dd>{values.receiptNumber || '未填写'}</dd></div>
              <div><dt>受理单位（自填）</dt><dd>{values.acceptingUnit || '未填写'}</dd></div>
              <div><dt>沟通/报案日期（自填）</dt><dd>{values.contactDate || '未填写'}</dd></div>
              <div><dt>记录的状态原话（自填）</dt><dd>{values.statusNote || '未填写'}</dd></div>
              <div><dt>后续沟通记录（自填）</dt><dd>{values.followUpNotes || '未填写'}</dd></div>
            </dl>
            <p className="muted">以上内容只来自本人填写，不代表公安机关系统中的真实状态。</p>
          </section>
        </>
      )}
    </section>
  );
}

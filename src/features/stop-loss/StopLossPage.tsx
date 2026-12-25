import { useEffect, useState } from 'react';
import { bankContactFallback } from '../../data/bankContacts';
import { hotlines } from '../../data/hotlines';
import { getCompletedStopLossSteps, saveCompletedStopLossSteps } from '../../db/repositories';

const steps = [
  {
    id: 'police',
    title: '1. 立即报警',
    description: '拨打 110，说明转账时间、金额、收款账户和对方联系方式。尽量保存原始聊天与转账记录。',
  },
  {
    id: 'bank',
    title: '2. 联系银行或支付平台',
    description: '请求核查是否还能采取止付、挂失等措施，并询问需要准备的材料；是否能处理由机构核实决定。',
  },
  {
    id: 'account',
    title: '3. 保护账户和设备',
    description: '停止与对方联系；从可信设备修改相关密码、退出陌生登录、开启安全验证。若 SIM 卡或设备异常，联系运营商官方渠道。',
  },
] as const;

const bankCallScript = '您好，我怀疑遭遇电信网络诈骗，刚发生一笔转账。请帮我核查是否还能采取止付或账户保护措施，并告知需要准备哪些材料。';

export function StopLossPage() {
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let isMounted = true;
    getCompletedStopLossSteps()
      .then((savedSteps) => {
        if (isMounted) setCompletedStepIds(savedSteps);
      })
      .catch(() => {
        if (isMounted) setStatus('读取本机进度失败。请检查浏览器存储权限；本页步骤仍可查看。');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleStepChange(stepId: string, isComplete: boolean) {
    const previousSteps = completedStepIds;
    const nextSteps = isComplete
      ? [...new Set([...previousSteps, stepId])]
      : previousSteps.filter((id) => id !== stepId);

    setCompletedStepIds(nextSteps);
    setIsSaving(true);
    setStatus('');

    try {
      await saveCompletedStopLossSteps(nextSteps);
      setStatus('进度已保存在这台设备。');
    } catch {
      setCompletedStepIds(previousSteps);
      setStatus('保存失败，进度未能保存在这台设备。请检查浏览器存储权限。');
    } finally {
      setIsSaving(false);
    }
  }

  async function copyBankScript() {
    try {
      await navigator.clipboard.writeText(bankCallScript);
      setStatus('联系话术已复制。');
    } catch {
      setStatus('无法自动复制，请手动选择下方话术并复制。');
    }
  }

  return (
    <section className="page-card stop-loss-page" aria-labelledby="stop-loss-title">
      <p className="eyebrow">先处理眼前的事</p>
      <h1 id="stop-loss-title">马上止损</h1>
      <p className="muted">
        先停止继续转账。以下措施不能保证资金追回，也不代表银行或警方已受理。
      </p>

      <ol className="stop-loss-steps">
        {steps.map((step) => (
          <li className="stop-loss-step" key={step.id}>
            <div className="step-heading">
              <h2>{step.title}</h2>
              <label className="step-check">
                <input
                  type="checkbox"
                  aria-label={`完成：${step.title}`}
                  checked={completedStepIds.includes(step.id)}
                  disabled={isLoading || isSaving}
                  onChange={(event) => void handleStepChange(step.id, event.target.checked)}
                />
                <span>已完成</span>
              </label>
            </div>
            <p>{step.description}</p>
            {step.id === 'police' && (
              <a className="button button-primary" href="tel:110">拨打 110</a>
            )}
            {step.id === 'bank' && (
              <div className="bank-contact">
                <strong>{bankContactFallback.display}</strong>
                <p>{bankContactFallback.instruction}</p>
                <div className="call-script">
                  <p>{bankCallScript}</p>
                  <button className="button button-secondary" type="button" onClick={() => void copyBankScript()}>
                    复制联系话术
                  </button>
                </div>
                <small>
                  信息来源：{bankContactFallback.sourceName}；核对日期：{bankContactFallback.checkedAt}。
                  {bankContactFallback.sourceDate}
                </small>
              </div>
            )}
          </li>
        ))}
      </ol>

      <section className="contact-sources" aria-labelledby="contact-sources-title">
        <h2 id="contact-sources-title">官方求助入口</h2>
        {hotlines.filter((hotline) => hotline.id !== 'report-spam').map((hotline) => (
          <p key={hotline.id}>
            <a href={hotline.href}>{hotline.value} · {hotline.label}</a>
            <small>
              来源：<a href={hotline.sourceUrl} target="_blank" rel="noreferrer">{hotline.sourceName}</a>
              {hotline.sourceDate ? `（${hotline.sourceDate}）` : '（页面未标发布日期）'}；核对：{hotline.checkedAt}。
              {hotline.verificationNote ? ` ${hotline.verificationNote}` : ''}
            </small>
          </p>
        ))}
      </section>
      <p className="save-status" role="status" aria-live="polite">
        {isLoading ? '正在读取本机进度…' : status}
      </p>
    </section>
  );
}

import { useState } from 'react';

function buildFamilyCardText(callbackNumber: string): string {
  const callback = callbackNumber.trim()
    ? `如需联系我，请拨打我填写的回拨号码：${callbackNumber.trim()}。`
    : '我暂未填写回拨号码，请按平时熟悉的联系方式联系我。';
  return [
    '我正在处理一件诈骗相关的事，请先给我一点时间。',
    '请不要责怪我。请不要再转账、借钱、交密码或联系声称能追回资金的人。',
    '如需帮忙，请陪我通过官方渠道核实和处理。',
    callback,
    '请不要转发或公开这张卡片。',
  ].join('\n');
}

export function FamilyCardPage() {
  const [callbackNumber, setCallbackNumber] = useState('');
  const [status, setStatus] = useState('');

  const cardText = buildFamilyCardText(callbackNumber);

  async function copyCard() {
    try {
      await navigator.clipboard.writeText(cardText);
      setStatus('家人卡内容已复制；是否发送由你决定。');
    } catch {
      setStatus('无法自动复制；内容未发送。请手动选择下方预览内容。');
    }
  }

  async function shareCard() {
    if (!navigator.share) {
      setStatus('此浏览器不支持系统分享；内容未发送。你可以选择复制后自行发送。');
      return;
    }
    try {
      await navigator.share({ title: '给家人的提醒', text: cardText });
      setStatus('已打开系统分享；是否发送由你在系统中确认。');
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === 'AbortError') {
        setStatus('分享已取消；内容未发送。');
        return;
      }
      setStatus('系统分享失败；内容未发送。');
    }
  }

  return (
    <section className="page-card family-card-page" aria-labelledby="family-card-title">
      <p className="eyebrow">只由你决定是否分享</p>
      <h1 id="family-card-title">给家人的提醒卡</h1>
      <p className="muted">
        这张卡只包含通用提醒和你自行填写的回拨号码，不包含姓名、账号、证据或回执编号。
      </p>
      <label className="family-phone-field">
        回拨号码（可选，不保存）
        <input
          type="tel"
          value={callbackNumber}
          maxLength={40}
          autoComplete="off"
          onChange={(event) => {
            setCallbackNumber(event.target.value);
            setStatus('');
          }}
        />
      </label>
      <p className="muted">号码只保存在本页临时状态；关闭或刷新本页后号码会清空。</p>
      <section className="family-card-preview" aria-labelledby="family-card-preview-title">
        <h2 id="family-card-preview-title">家人卡预览</h2>
        <pre>{cardText}</pre>
      </section>
      <div className="button-row">
        <button className="button button-primary" type="button" onClick={() => void copyCard()}>
          复制家人卡内容
        </button>
        <button className="button button-secondary" type="button" onClick={() => void shareCard()}>
          打开系统分享
        </button>
      </div>
      {status && <p className="save-status" role="status">{status}</p>}
    </section>
  );
}

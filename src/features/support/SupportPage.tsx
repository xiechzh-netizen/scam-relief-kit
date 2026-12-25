import { useState } from 'react';
import { hotlines, supportContacts } from '../../data/hotlines';

const draftTemplate = '我遇到诈骗，情绪有些乱。请陪我通过官方渠道核实和处理，不要替我转账，也不要联系声称能追回的人。';
const emergencyContacts = [
  hotlines.find((contact) => contact.id === 'police'),
  supportContacts.find((contact) => contact.id === 'emergency-medical'),
].filter((contact) => contact !== undefined);
const supportServices = supportContacts.filter((contact) => contact.id !== 'emergency-medical');

export function SupportPage() {
  const [draft, setDraft] = useState(draftTemplate);
  const [status, setStatus] = useState('');

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus('求助草稿已复制；不会自动发送。是否发送由你决定。');
    } catch {
      setStatus('无法自动复制；草稿未发送。请手动选择文字。');
    }
  }

  return (
    <section className="page-card support-page" aria-labelledby="support-title">
      <p className="eyebrow">心理与法律支持</p>
      <h1 id="support-title">你不必独自处理</h1>
      <p className="supportive-copy">
        被骗不是你的错。先保证人身安全，再找一位你信任的人陪你通过官方渠道处理。
      </p>

      <section className="urgent-support" aria-labelledby="urgent-support-title">
        <h2 id="urgent-support-title">紧急人身安全</h2>
        <p>
          如果你或他人正面临立即的人身危险，或有自伤风险，请立即联系警方或医疗急救，并告知附近可信任的人陪伴。
        </p>
        <div className="support-contact-grid">
          {emergencyContacts.map((contact) => (
            <a className="support-contact" href={contact.href} key={contact.id}>
              <strong>{contact.value} · {contact.label}</strong>
              <small>{contact.sourceName} · 来源日期：{contact.sourceDate} · 核对：{contact.checkedAt}</small>
            </a>
          ))}
        </div>
      </section>

      <section className="support-section" aria-labelledby="support-services-title">
        <h2 id="support-services-title">心理与法律官方入口</h2>
        <div className="support-contact-grid">
          {supportServices.map((contact) => (
            <article className="support-contact" key={contact.id}>
              <h3>{contact.label}</h3>
              <a
                href={contact.href}
                rel={contact.channel === 'website' ? 'noreferrer' : undefined}
                target={contact.channel === 'website' ? '_blank' : undefined}
              >
                {contact.value}
              </a>
              <small>
                来源：<a href={contact.sourceUrl} target="_blank" rel="noreferrer">{contact.sourceName}</a>
                {contact.sourceDate && <> · 来源日期：{contact.sourceDate}</>}
                {' '}· 核对：{contact.checkedAt}
              </small>
              {contact.verificationNote && <small>{contact.verificationNote}</small>}
            </article>
          ))}
        </div>
        <p className="muted">
          12356 各地接通与服务时段可能不同。12348 提供官方法律服务入口；本工具不提供个案法律结论。
        </p>
      </section>

      <section className="support-section" aria-labelledby="trusted-person-title">
        <h2 id="trusted-person-title">给可信任的人的求助草稿</h2>
        <p className="muted">内容由你修改；只有你主动复制后才会进入剪贴板，本工具不会替你发送。</p>
        <label className="support-draft-label">
          给可信任的人的求助草稿
          <textarea
            value={draft}
            maxLength={1000}
            rows={4}
            onChange={(event) => {
              setDraft(event.target.value);
              setStatus('');
            }}
          />
        </label>
        <button className="button button-primary" type="button" onClick={() => void copyDraft()}>
          复制求助草稿
        </button>
        {status && <p className="save-status" role="status">{status}</p>}
      </section>
    </section>
  );
}

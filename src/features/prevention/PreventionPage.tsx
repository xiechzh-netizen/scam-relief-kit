import { useEffect, useState } from 'react';
import { publicCases } from '../../data/cases';

const hardStopSignals = [
  '催你继续转账、贷款、借钱，或先付解冻费、保证金、手续费。',
  '索要验证码、密码，要求屏幕共享，或让你安装远程控制软件。',
  '冒充警方、银行或平台，要求把钱转入“安全账户”或指定钱包。',
  '承诺追回、退款或高收益，却要求先交钱、交账号或继续操作。',
];

const questions = [
  '对方是否催你尽快转账、贷款或借钱？',
  '是否要求把钱转入“安全账户”、指定钱包或陌生账户？',
  '是否索要验证码、密码、屏幕共享或远程控制权限？',
  '是否要求先交手续费、保证金或解冻费，才能退款或追回？',
  '是否让你通过陌生链接、二维码或非官方渠道继续操作？',
  '是否要求你保密，或阻止你自己联系银行、警方及平台官方渠道？',
  '是否用“账户冻结、违法涉案、马上处理”等说法施压转账？',
  '是否承诺稳赚、返利或保证追回，并要求你继续投入？',
];

type Answer = 'yes' | 'no' | 'unsure';

function buildReadingText(): string {
  return [
    '反诈提醒。任何自测都不能保证绝对安全。',
    ...hardStopSignals,
    publicCases.length
      ? publicCases.map(({ title, summary }) => `${title}。${summary}`).join('。')
      : '本工具目前没有通过来源核验的公开案例，不用未经核实的故事替代步骤。',
  ].join('。');
}

export function PreventionPage() {
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [speechStatus, setSpeechStatus] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const speechAvailable = typeof window !== 'undefined'
    && typeof window.speechSynthesis?.speak === 'function'
    && typeof window.SpeechSynthesisUtterance === 'function';

  useEffect(() => () => {
    if (speechAvailable) window.speechSynthesis.cancel();
  }, [speechAvailable]);

  const yesCount = Object.values(answers).filter((answer) => answer === 'yes').length;
  const answeredCount = Object.keys(answers).length;
  const unsureCount = Object.values(answers).filter((answer) => answer === 'unsure').length;
  let result = `已回答 ${answeredCount}/8。任何一题不确定时，先停下并通过官方渠道核实。`;
  if (yesCount > 0) {
    result = '先停止转账和操作。至少一项风险信号符合；通过官方渠道自行核实，不要按对方给的联系方式回拨。';
  } else if (answeredCount === questions.length && unsureCount > 0) {
    result = '仍有不确定项。先不要继续转账、借款或安装软件，通过官方渠道核实。';
  } else if (answeredCount === questions.length) {
    result = '你选择的答案未出现这些信号，但这不代表安全，也不能排除诈骗。';
  }

  function startReading(restart = false) {
    if (!speechAvailable) {
      setSpeechStatus('当前浏览器不支持本机语音朗读；文字内容仍可阅读，未发送网络请求。');
      return;
    }
    if (restart) window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(buildReadingText());
    utterance.lang = 'zh-CN';
    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      setSpeechStatus('本机语音朗读未能完成；请直接阅读页面文字。');
    };
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
    setIsPaused(false);
    setSpeechStatus('正在使用浏览器本机语音朗读；不会连接语音服务。');
  }

  function pauseOrResume() {
    if (!speechAvailable) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }

  function stopReading() {
    if (speechAvailable) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
    setSpeechStatus('已停止朗读。');
  }

  return (
    <section className="page-card prevention-page" aria-labelledby="prevention-title">
      <p className="eyebrow">预防模式</p>
      <h1 id="prevention-title">先停一下，再核实</h1>
      <p className="muted">
        下列信号用于提醒，不是鉴定结论。不要向页面填写账号、密码、验证码或真实案件信息。
      </p>

      <section className="prevention-section" aria-labelledby="hard-stop-title">
        <h2 id="hard-stop-title">四个硬停信号</h2>
        <ol className="hard-stop-list">
          {hardStopSignals.map((signal) => <li key={signal}>{signal}</li>)}
        </ol>
      </section>

      <section className="prevention-section" aria-labelledby="self-check-title">
        <h2 id="self-check-title">8 问自查</h2>
        <p className="muted">判定规则：只要任一题选“是”，先停止转账和操作；全部选“否”也不代表安全。</p>
        <div className="self-check-list">
          {questions.map((question, index) => (
            <fieldset key={question}>
              <legend>{index + 1}. {question}</legend>
              <div className="self-check-options">
                {([
                  ['yes', '是'],
                  ['no', '否'],
                  ['unsure', '不确定'],
                ] as const).map(([value, label]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={`self-check-${index}`}
                      value={value}
                      checked={answers[index] === value}
                      onChange={() => setAnswers((current) => ({ ...current, [index]: value }))}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <p className={`self-check-result${yesCount ? ' has-warning' : ''}`} role="status" aria-live="polite">
          {result}
        </p>
      </section>

      <section className="prevention-section" aria-labelledby="case-reading-title">
        <h2 id="case-reading-title">公开案例阅读</h2>
        {publicCases.length ? (
          <ul className="public-case-list">
            {publicCases.map((item) => (
              <li key={item.id}>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <p>
                  来源：{item.sourceOrganization} · 发布：{item.publishedAt} · 核对：{item.verifiedAt}
                </p>
                <a href={item.sourceUrl} target="_blank" rel="noreferrer">查看来源原文</a>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <p className="empty-state">暂无可靠案例，只给你步骤</p>
            <p className="muted">本工具尚无通过来源核验的公开案例，不以未经核实的故事替代步骤。</p>
          </>
        )}
      </section>

      <section className="prevention-section" aria-labelledby="read-aloud-title">
        <h2 id="read-aloud-title">本机朗读</h2>
        <p className="muted">使用浏览器自带的语音合成，不下载语音、不向网络服务发送文字。</p>
        {speechAvailable ? (
          <div className="button-row">
            <button className="button button-primary" type="button" onClick={() => startReading()}>
              开始朗读
            </button>
            {isSpeaking && (
              <>
                <button className="button button-secondary" type="button" onClick={pauseOrResume}>
                  {isPaused ? '继续朗读' : '暂停朗读'}
                </button>
                <button className="button button-secondary" type="button" onClick={() => startReading(true)}>
                  重新开始
                </button>
                <button className="button button-secondary" type="button" onClick={stopReading}>
                  停止朗读
                </button>
              </>
            )}
          </div>
        ) : (
          <p className="muted">当前浏览器不支持本机语音朗读；文字内容仍可阅读，未发送网络请求。</p>
        )}
        {speechStatus && <p className="save-status" role="status">{speechStatus}</p>}
      </section>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { hotlines } from '../../data/hotlines';

export function HomePage() {
  return (
    <div className="home-page">
      <section className="home-intro" aria-labelledby="home-title">
        <p className="eyebrow">先停下来 · 现在就做一件事</p>
        <h1 id="home-title">先别慌。<br />被骗不是你的错。</h1>
        <p className="lead">现在只做三件事，我们一步一步来。</p>
        <p className="stop-warning">
          不要再转任何一笔——包括贷款、借钱。
        </p>
      </section>

      <section className="action-list" aria-label="现在要做的三件事">
        <Link className="action-card action-primary" to="/breathing">
          <span className="action-number">1</span>
          <span className="action-copy">
            <strong>先稳住</strong>
            <small>跟着呼吸 30 秒</small>
          </span>
          <span className="action-arrow" aria-hidden="true">›</span>
        </Link>
        <Link className="action-card" to="/stop-loss">
          <span className="action-number">2</span>
          <span className="action-copy">
            <strong>马上止损</strong>
            <small>报警、联系银行、改密</small>
          </span>
          <span className="action-arrow" aria-hidden="true">›</span>
        </Link>
        <Link className="action-card" to="/evidence">
          <span className="action-number">3</span>
          <span className="action-copy">
            <strong>留下证据</strong>
            <small>材料只保存在这台设备</small>
          </span>
          <span className="action-arrow" aria-hidden="true">›</span>
        </Link>
      </section>

      <section className="emergency-panel" aria-labelledby="emergency-title">
        <h2 id="emergency-title">需要马上联系</h2>
        <div className="emergency-links">
          {hotlines.map((hotline) => (
            <a
              className="emergency-link"
              href={hotline.href}
              key={hotline.id}
              rel={hotline.channel === 'website' ? 'noreferrer' : undefined}
              target={hotline.channel === 'website' ? '_blank' : undefined}
            >
              <strong>{hotline.value}</strong>
              <span>{hotline.label}</span>
              <small>{hotline.sourceName} · 核对：{hotline.checkedAt}</small>
            </a>
          ))}
        </div>
      </section>

      <aside className="second-scam-warning">
        <span className="warning-icon" aria-hidden="true">!</span>
        <p>
          <strong>警惕二次诈骗：</strong>
          任何人说能帮你追回、但要先收费，都是诈骗。不要交钱，不要给验证码。
        </p>
      </aside>

      <div className="home-links">
        <Link to="/next-steps">我没事，先看下一步</Link>
        <Link to="/prevention">我还没被骗，先学一下</Link>
        <Link to="/support">我需要心理或法律支持</Link>
      </div>
    </div>
  );
}

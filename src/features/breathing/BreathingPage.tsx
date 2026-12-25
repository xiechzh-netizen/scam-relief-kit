import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const SECONDS_PER_ROUND = 14;
const TOTAL_ROUNDS = 5;
const TOTAL_SECONDS = SECONDS_PER_ROUND * TOTAL_ROUNDS;

type Phase = {
  name: string;
  instruction: string;
  length: number;
  start: number;
};

const phases: Phase[] = [
  { name: '吸气', instruction: '慢慢吸气', length: 4, start: 0 },
  { name: '屏住', instruction: '轻轻停住', length: 4, start: 4 },
  { name: '呼气', instruction: '慢慢呼出来', length: 6, start: 8 },
];

function getBreathingState(elapsed: number) {
  const withinRound = elapsed % SECONDS_PER_ROUND;
  const phase = phases.slice().reverse().find(({ start }) => withinRound >= start) ?? phases[0];

  return {
    phase,
    remaining: phase.length - (withinRound - phase.start),
    round: Math.min(Math.floor(elapsed / SECONDS_PER_ROUND) + 1, TOTAL_ROUNDS),
  };
}

export function BreathingPage() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const complete = elapsed >= TOTAL_SECONDS;
  const { phase, remaining, round } = getBreathingState(Math.min(elapsed, TOTAL_SECONDS - 1));

  useEffect(() => {
    if (!running || complete) {
      return;
    }

    const timer = window.setInterval(() => {
      setElapsed((current) => Math.min(current + 1, TOTAL_SECONDS));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [complete, running]);

  return (
    <section className="breathing-page" aria-labelledby="breathing-title">
      <Link className="back-link" to="/">← 返回首页</Link>
      <p className="eyebrow">先把身体带回现在</p>
      <h1 id="breathing-title">跟着节奏，慢慢呼吸</h1>
      <p className="muted">现在只需要做这一个呼吸。你可以随时暂停或跳过。</p>

      <div className={`breathing-orb phase-${phase.name}`} aria-hidden="true">
        <span>{complete ? '完成' : phase.name}</span>
      </div>

      <p className="breathing-count" aria-live="polite">
        {complete
          ? `你已经完成 ${TOTAL_ROUNDS} 轮。先坐稳，喝一口水。`
          : `第 ${round} / ${TOTAL_ROUNDS} 轮 · ${phase.instruction} · ${remaining} 秒`}
      </p>

      <div className="breathing-controls">
        {!complete && (
          <button
            className="button button-primary"
            onClick={() => setRunning((current) => !current)}
            type="button"
          >
            {running ? '暂停' : elapsed === 0 ? '开始呼吸' : '继续'}
          </button>
        )}
        <Link className={complete ? 'button button-primary' : 'button button-secondary'} to="/">
          {complete ? '返回首页' : '跳过，返回首页'}
        </Link>
      </div>

      <p className="supportive-copy">被骗不是你的错。你现在正在做一件保护自己的事。</p>
      <Link className="back-link" to="/support">需要心理或法律支持</Link>
    </section>
  );
}

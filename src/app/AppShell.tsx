import { NavLink, Outlet } from 'react-router-dom';
import { Disclaimer } from './Disclaimer';

const navigation = [
  { to: '/', label: '首页', end: true },
  { to: '/stop-loss', label: '止损' },
  { to: '/evidence', label: '证据' },
  { to: '/timeline', label: '时间线' },
  { to: '/report', label: '报案材料' },
  { to: '/next-steps', label: '下一步' },
  { to: '/progress', label: '进度' },
  { to: '/family', label: '家人卡' },
  { to: '/privacy', label: '隐私' },
  { to: '/support', label: '支持' },
];

export function AppShell() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/" aria-label="反诈紧急包首页">
          <span className="brand-mark" aria-hidden="true">止</span>
          <span>反诈紧急包</span>
        </NavLink>
        <span className="local-badge">只保存在本机</span>
      </header>

      <nav className="main-nav" aria-label="主要导航">
        {navigation.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="page-content">
        <Outlet />
      </main>

      <Disclaimer />
    </div>
  );
}

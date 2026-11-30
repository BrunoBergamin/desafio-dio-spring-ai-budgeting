import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../ui/ThemeContext';
import { useLang } from '../i18n/language';
import { LanguageSwitch } from './LanguageSwitch';

const links = [
  { to: '/painel', pt: 'Painel', en: 'Dashboard', icon: '📊' },
  { to: '/conversa', pt: 'Lumi', en: 'Lumi', icon: '✨' },
  { to: '/transacoes', pt: 'Gastos', en: 'Transactions', icon: '🧾' },
  { to: '/recorrentes', pt: 'Recorrentes', en: 'Recurring', icon: '🔁' },
  { to: '/metas', pt: 'Metas', en: 'Goals', icon: '🏦' },
  { to: '/orcamentos', pt: 'Orçamentos', en: 'Budgets', icon: '🎯' },
  { to: '/whatsapp', pt: 'WhatsApp', en: 'WhatsApp', icon: '💬' },
];

/** "Alex (demo)" vira "A", e nao "A(": so palavras que comecam com letra contam. */
const initials = (name?: string) =>
  (name ?? '?').split(' ').filter((p) => /^\p{L}/u.test(p)).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

export function Layout() {
  const { user, logout, demo } = useAuth();
  const { theme, toggle } = useTheme();
  const { t } = useLang();
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          <span>{t('Controle Financeiro', 'Expense Tracker')}</span>
        </div>
        <nav className="nav" aria-label={t('principal', 'main')}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              <span aria-hidden>{l.icon}</span> <span className="nav-label">{t(l.pt, l.en)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="user-box">
          <LanguageSwitch />
          <button className="btn ghost icon" onClick={toggle}
                  aria-label={theme === 'dark' ? t('tema claro', 'light theme') : t('tema escuro', 'dark theme')}
                  title={t('alternar tema', 'toggle theme')}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <span className="avatar" title={user?.email}>{initials(user?.name)}</span>
          <span className="user-name">{user?.name}</span>
          {demo ? (
            <span className="pill" title={t('conta de demonstração, com dados fictícios', 'demo account with made-up data')}>
              {t('modo demo', 'demo mode')}
            </span>
          ) : (
            <button className="btn ghost small" onClick={logout}>{t('Sair', 'Log out')}</button>
          )}
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

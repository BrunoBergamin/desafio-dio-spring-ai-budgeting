import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../api/client';
import { useLang } from '../i18n/language';
import { LanguageSwitch } from '../components/LanguageSwitch';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { t } = useLang();

  if (user) return <Navigate to="/painel" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      navigate((location.state as { from?: string } | null)?.from ?? '/painel', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t('Não foi possível entrar.', 'Could not log in.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-hero">
        <span className="brand-dot big" />
        <h1>Lumi</h1>
        <p className="muted">{t('sua assistente de gastos por voz', 'your voice expense assistant')}</p>
        <ul className="auth-points">
          <li>🎙️ {t('fale o gasto, ela registra', 'say what you spent, she saves it')}</li>
          <li>🎯 {t('avisa quando o orçamento aperta', 'warns you when a budget gets tight')}</li>
          <li>💬 {t('responde pelo site ou pelo WhatsApp', 'answers on the website or on WhatsApp')}</li>
        </ul>
        <LanguageSwitch />
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h2>{t('Entrar', 'Log in')}</h2>
        <label>
          {t('E-mail', 'Email')}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoFocus />
        </label>
        <label>
          {t('Senha', 'Password')}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? t('Entrando…', 'Logging in…') : t('Entrar', 'Log in')}</button>
        <p className="muted small center">
          {t('Ainda não tem conta?', "Don't have an account?")} <Link to="/cadastro">{t('Criar conta', 'Sign up')}</Link>
        </p>
      </form>
    </div>
  );
}

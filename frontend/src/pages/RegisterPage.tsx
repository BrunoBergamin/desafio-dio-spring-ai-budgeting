import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../api/client';
import { useLang } from '../i18n/language';
import { LanguageSwitch } from '../components/LanguageSwitch';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { t } = useLang();

  if (user) return <Navigate to="/painel" replace />;

  const strong = password.length >= 12;
  const strength = strong ? t('forte', 'strong') : password.length >= 8 ? 'ok' : t('curta', 'too short');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(name, email, password);
      navigate('/painel', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t('Não foi possível criar a conta.', 'Could not create the account.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-hero">
        <span className="brand-dot big" />
        <h1>{t('Criar conta', 'Sign up')}</h1>
        <p className="muted">{t('leva dez segundos', 'it takes ten seconds')}</p>
        <LanguageSwitch />
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <label>
          {t('Nome', 'Name')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="name" autoFocus />
        </label>
        <label>
          {t('E-mail', 'Email')}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          {t('Senha', 'Password')} <span className="muted small">{t('(mínimo 8 caracteres)', '(at least 8 characters)')} {password && <span className={`pill ${strong ? 'ok' : ''}`}>{strength}</span>}</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={72} autoComplete="new-password" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? t('Criando…', 'Creating…') : t('Criar conta', 'Sign up')}</button>
        <p className="muted small center">
          {t('Já tem conta?', 'Already have an account?')} <Link to="/login">{t('Entrar', 'Log in')}</Link>
        </p>
      </form>
    </div>
  );
}

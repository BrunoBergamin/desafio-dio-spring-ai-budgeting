import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useLang, type Lang } from '../i18n/language';
import { useToast } from '../ui/Toast';
import { errorMessage } from '../api/client';

const OPTIONS: { value: Lang; label: string; title: string }[] = [
  { value: 'pt', label: 'PT', title: 'Português (valores em reais)' },
  { value: 'en', label: 'EN', title: 'English (amounts in US dollars)' },
];

/** Botão PT | EN. Na demo, cada idioma abre a conta demo dele; numa conta real, o idioma fica salvo nela. */
export function LanguageSwitch() {
  const { lang, t } = useLang();
  const { changeLanguage } = useAuth();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);

  const pick = async (next: Lang) => {
    if (next === lang || busy) return;
    setBusy(true);
    try {
      await changeLanguage(next);
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lang-switch" role="group" aria-label={t('idioma', 'language')}>
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" title={o.title} aria-pressed={lang === o.value} disabled={busy}
                className={lang === o.value ? 'active' : ''} onClick={() => pick(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

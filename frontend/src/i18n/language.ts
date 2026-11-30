import { useSyncExternalStore } from 'react';

/** Os dois idiomas do site. A conta guarda o dela no servidor; antes do login vale o do navegador. */
export type Lang = 'pt' | 'en';

const KEY = 'lumi.lang';
const listeners = new Set<() => void>();

const browserLang = (): Lang => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch { /* modo anonimo ou storage bloqueado: segue o navegador */ }
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'pt-BR';
  return nav?.toLowerCase().startsWith('en') ? 'en' : 'pt';
};

let current: Lang = browserLang();

const applyToDocument = (lang: Lang) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
};
applyToDocument(current);

export const getLang = (): Lang => current;

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  applyToDocument(lang);
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/**
 * Texto nos dois idiomas, lado a lado no codigo: tr('Salvar', 'Save').
 * Com so dois idiomas isso e mais facil de revisar do que um arquivo de chaves.
 */
export const tr = (pt: string, en: string): string => (current === 'en' ? en : pt);

/** Locale para datas e numeros ("pt-BR" ou "en-US"). */
export const locale = (): string => (current === 'en' ? 'en-US' : 'pt-BR');

/** Faz o componente desenhar de novo quando o idioma muda. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { lang, t: tr };
}

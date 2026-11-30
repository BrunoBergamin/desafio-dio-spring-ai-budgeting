import { useCallback, useEffect, useState } from 'react';
import { getLang } from '../i18n/language';

const KEY = 'lumi.voice';

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

/**
 * Escolhe a voz mais natural do idioma. Os navegadores trazem vozes de qualidade muito diferente:
 * as "Natural"/"Neural" do Edge e as do Google no Chrome soam bem melhor que as vozes antigas do sistema.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | undefined {
  const wanted = lang.toLowerCase();
  const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === wanted);
  const sameLanguage = exact.length ? exact : voices.filter((v) => v.lang.toLowerCase().startsWith(wanted.slice(0, 2)));
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|neural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/online/i.test(v.name) ? 1 : 0);
  return [...sameLanguage].sort((a, b) => score(b) - score(a))[0];
}

/**
 * Voz da Lumi pela Web Speech API: o proprio navegador le a resposta em voz alta. Nao custa nada,
 * nao passa por servidor e funciona em portugues e em ingles. Quem nao quiser, desliga (fica salvo).
 */
export function useSpeech() {
  const [enabled, setEnabled] = useState(() => {
    if (!supported()) return false;
    try { return localStorage.getItem(KEY) !== '0'; } catch { return true; }
  });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (supported() ? window.speechSynthesis.getVoices() : []));

  // As vozes chegam depois que a pagina abre (evento voiceschanged)
  useEffect(() => {
    if (!supported()) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!supported() || !text.trim()) return;
    const lang = getLang() === 'en' ? 'en-US' : 'pt-BR';
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    const voice = pickVoice(voices, lang);
    if (voice) utterance.voice = voice;
    utterance.rate = 1.05;
    window.speechSynthesis.cancel(); // uma resposta por vez
    window.speechSynthesis.speak(utterance);
  }, [voices]);

  const toggle = useCallback(() => {
    setEnabled((on) => {
      const next = !on;
      try { localStorage.setItem(KEY, next ? '1' : '0'); } catch { /* ignore */ }
      if (!next && supported()) window.speechSynthesis.cancel();
      return next;
    });
  }, []);

  return { supported: supported(), enabled, toggle, speak };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/language';

export interface ChatMessage {
  id: number;
  role: 'user' | 'lumi';
  text: string;
  at: string;
  kind?: 'text' | 'transcription' | 'audio' | 'error';
  audioUrl?: string;
}

const KEY = (conversation: string, userId: string) => `lumi.chat.${userId}.${conversation}`;

const welcome = (): ChatMessage => ({
  id: 1,
  role: 'lumi',
  text: tr(
    'Oi! Eu sou a Lumi. Fale, escreva ou envie um áudio (até os do WhatsApp) com um gasto ou uma receita, tipo "gastei 45 reais no mercado" ou "recebi 5200 de salário". Também dá para perguntar "quanto gastei este mês?" e "sobrou quanto?".',
    'Hi! I\'m Lumi. Talk, type or send an audio (even WhatsApp voice notes) with an expense or some income, like "I spent 45 dollars on groceries" or "I got my 3800 dollar salary". You can also ask "how much did I spend this month?" and "how much is left?".',
  ),
  at: new Date().toISOString(),
});

/**
 * Historico da conversa guardado no navegador (localStorage), por usuario e por conversa.
 * URLs de audio (blob:) nao sobrevivem a recarga, entao sao descartadas ao salvar.
 */
export function useChatHistory(conversation: string, userId: string) {
  const key = KEY(conversation, userId);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(key);
      const parsed = saved ? (JSON.parse(saved) as ChatMessage[]) : [];
      return parsed.length ? parsed : [welcome()];
    } catch {
      return [welcome()];
    }
  });
  const nextId = useRef(Math.max(0, ...messages.map((m) => m.id)) + 1);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(messages.slice(-200).map(({ audioUrl: _drop, ...m }) => m)));
    } catch {
      /* modo privado ou cota cheia: a conversa segue so em memoria */
    }
  }, [key, messages]);

  const push = useCallback((m: Omit<ChatMessage, 'id' | 'at'>) => {
    const id = nextId.current++;
    setMessages((prev) => [...prev, { ...m, id, at: new Date().toISOString() }]);
    return id;
  }, []);

  const patch = useCallback((id: number, changes: Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...changes } : m)));
  }, []);

  const reset = useCallback(() => {
    setMessages([{ ...welcome(), text: tr('Conversa nova. O que você gastou?', 'New chat. What did you spend?') }]);
  }, []);

  return { messages, push, patch, reset };
}

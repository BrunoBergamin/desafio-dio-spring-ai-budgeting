import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import axios from 'axios';
import { assistantApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useRecorder, type Recording } from '../hooks/useRecorder';
import { useChatHistory } from '../hooks/useChatHistory';
import { useAlerts, useSummary } from '../hooks/useFinance';
import { useSpeech } from '../hooks/useSpeech';
import { useLang } from '../i18n/language';
import { invalidateFinancial } from '../lib/queryClient';
import { MicButton } from '../components/MicButton';
import { CategoryChart } from '../components/CategoryChart';
import { BudgetBar } from '../components/BudgetBar';
import { Confirm, Skeleton } from '../ui/primitives';
import { useToast } from '../ui/Toast';
import { AUDIO_ACCEPT, clock, money } from '../utils/format';

const CONVERSATION = 'web';
const MAX_UPLOAD = 10 * 1024 * 1024;

export function ChatPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const { t } = useLang();
  const speech = useSpeech();
  const { messages, push, patch, reset } = useChatHistory(CONVERSATION, user?.id ?? 'anon');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [wantAudio, setWantAudio] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const summary = useSummary();
  const alerts = useAlerts();

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  /** Cada audio da conversa vira um blob URL na memoria do navegador; ao sair da pagina, libera todos. */
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(
    () => () => messagesRef.current.forEach((m) => m.audioUrl && URL.revokeObjectURL(m.audioUrl)),
    [],
  );

  /** Resposta em texto: aparece na conversa e, com a voz ligada, o navegador le em voz alta. */
  const answer = useCallback((text: string) => {
    push({ role: 'lumi', text });
    if (speech.enabled) speech.speak(text);
  }, [push, speech]);

  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    setInput('');
    if (textRef.current) textRef.current.style.height = 'auto';
    push({ role: 'user', text });
    setBusy(true);
    try {
      const res = await assistantApi.chat(text, CONVERSATION);
      answer(res.answer);
      invalidateFinancial();
    } catch (err) {
      push({ role: 'lumi', text: errorMessage(err), kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const sendText = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      ask(input);
    }
  };

  const autoGrow = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  /** Audio gravado ou arquivo enviado: mesmo caminho. */
  const sendAudio = useCallback(async ({ blob, filename }: Recording) => {
    if (blob.size > MAX_UPLOAD) {
      notify('error', t('O áudio precisa ter no máximo 10 MB.', 'The audio must be 10 MB or less.'));
      return;
    }
    setBusy(true);
    const url = URL.createObjectURL(blob);
    const id = push({ role: 'user', text: t('áudio enviado', 'audio sent'), kind: 'audio', audioUrl: url });
    try {
      // Voz do servidor (MP3) so existe no perfil OpenAI; sem ela, a voz vem do navegador
      if (wantAudio && speech.enabled) {
        try {
          const mp3 = await assistantApi.voiceToVoice(blob, filename, CONVERSATION);
          push({ role: 'lumi', text: t('Resposta em áudio:', 'Audio reply:'), kind: 'audio', audioUrl: URL.createObjectURL(mp3) });
          invalidateFinancial();
          return;
        } catch (err) {
          if (!(axios.isAxiosError(err) && err.response?.status === 503)) throw err;
          setWantAudio(false); // perfil sem text-to-speech: daqui em diante a voz e a do navegador
        }
      }
      const res = await assistantApi.voiceToText(blob, filename, CONVERSATION);
      patch(id, { text: res.transcription ?? t('áudio enviado', 'audio sent'), kind: 'transcription' });
      answer(res.answer);
      invalidateFinancial();
    } catch (err) {
      push({ role: 'lumi', text: errorMessage(err), kind: 'error' });
    } finally {
      setBusy(false);
    }
  }, [wantAudio, speech.enabled, push, patch, notify, answer, t]);

  const recorder = useRecorder(sendAudio);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!/\.(ogg|opus|oga|m4a|mp3|wav|webm|mp4|flac|aac)$/i.test(file.name) && !file.type.startsWith('audio/')) {
      notify('error', t('Envie um arquivo de áudio (ogg, mp3, m4a, wav, webm...).', 'Send an audio file (ogg, mp3, m4a, wav, webm...).'));
      return;
    }
    sendAudio({ blob: file, filename: file.name });
  };

  const onFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    onFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    onFile(e.dataTransfer.files?.[0]);
  };

  const newConversation = async () => {
    setConfirmReset(false);
    await assistantApi.forget(CONVERSATION).catch(() => undefined);
    reset();
    notify('info', t('Conversa nova. A Lumi esqueceu o contexto anterior.', 'New chat. Lumi forgot the previous context.'));
  };

  return (
    <div className="grid-chat">
      <section
        className={`card chat ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="card-head">
          <div>
            <h2>{t('Conversa com a Lumi', 'Chat with Lumi')}</h2>
            <p className="muted small">
              {t('fale, escreva ou arraste um áudio aqui, inclusive as notas de voz do WhatsApp',
                'talk, type or drop an audio file here, even WhatsApp voice notes')}
            </p>
          </div>
          <div className="row-gap">
            {speech.supported && (
              <button className="btn ghost small" onClick={speech.toggle} aria-pressed={speech.enabled}
                      title={t('a Lumi lê as respostas em voz alta', 'Lumi reads her replies out loud')}>
                {speech.enabled ? t('🔊 voz ligada', '🔊 voice on') : t('🔇 voz desligada', '🔇 voice off')}
              </button>
            )}
            <button className="btn ghost small" onClick={() => setConfirmReset(true)}>{t('nova conversa', 'new chat')}</button>
          </div>
        </div>

        <div className="messages" ref={listRef} aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`bubble ${m.role} ${m.kind ?? ''}`}>
              {m.role === 'lumi' && <span className="bubble-avatar" aria-hidden>✨</span>}
              <div className="bubble-body">
                {m.kind === 'transcription' && <span className="bubble-tag">{t('você disse', 'you said')}</span>}
                {m.kind === 'error' && <span className="bubble-tag">{t('algo deu errado', 'something went wrong')}</span>}
                <p>{m.text}</p>
                {m.audioUrl && <audio controls autoPlay={m.role === 'lumi'} src={m.audioUrl} />}
                <span className="bubble-time">
                  {clock(m.at)}
                  {m.role === 'lumi' && !m.audioUrl && m.kind !== 'error' && speech.supported && (
                    <button type="button" className="bubble-speak" onClick={() => speech.speak(m.text)}
                            aria-label={t('ouvir esta resposta', 'listen to this reply')} title={t('ouvir', 'listen')}>
                      🔊
                    </button>
                  )}
                </span>
              </div>
            </div>
          ))}
          {busy && (
            <div className="bubble lumi">
              <span className="bubble-avatar" aria-hidden>✨</span>
              <div className="bubble-body typing"><span /><span /><span /></div>
            </div>
          )}
        </div>

        <div className="chat-tools">
          <div className="chat-audio">
            <MicButton {...recorder} disabled={busy} onStart={recorder.start} onStop={recorder.stop} />
            <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()} disabled={busy}
                    title={t('enviar um arquivo de áudio', 'send an audio file')}>
              📎 {t('enviar áudio', 'send audio')}
            </button>
            <input ref={fileRef} type="file" accept={AUDIO_ACCEPT} hidden onChange={onFileInput} aria-label={t('arquivo de áudio', 'audio file')} />
          </div>
          <form className="chat-form" onSubmit={sendText}>
            <textarea
              ref={textRef}
              rows={1}
              value={input}
              onChange={(e) => { setInput(e.target.value); autoGrow(e.target); }}
              onKeyDown={onKey}
              placeholder={t('ou escreva aqui… (Enter envia, Shift+Enter quebra linha)', 'or type here… (Enter sends, Shift+Enter adds a line)')}
              maxLength={500}
              disabled={busy}
              aria-label={t('mensagem para a Lumi', 'message to Lumi')}
            />
            <button className="btn primary" disabled={busy || !input.trim()}>{t('Enviar', 'Send')}</button>
          </form>
          {!wantAudio && speech.supported && (
            <p className="muted small">{t('A voz da Lumi vem do seu navegador.', "Lumi's voice comes from your browser.")}</p>
          )}
        </div>
        {dragging && <div className="drop-hint">{t('solte o áudio para enviar', 'drop the audio to send it')}</div>}
      </section>

      <aside className="side">
        <section className="card">
          <div className="card-head">
            <h3>{t('Este mês', 'This month')}</h3>
            {summary.data && <span className="total">{money(summary.data.total)}</span>}
          </div>
          {summary.isLoading ? <Skeleton lines={4} height={18} /> : <CategoryChart data={summary.data?.categories ?? []} />}
        </section>
        {(alerts.data?.length ?? 0) > 0 && (
          <section className="card">
            <div className="card-head"><h3>{t('Alertas de orçamento', 'Budget alerts')}</h3></div>
            <div className="stack">
              {alerts.data!.map((b) => <BudgetBar key={b.id} budget={b} />)}
            </div>
          </section>
        )}
      </aside>

      <Confirm open={confirmReset} title={t('Começar uma conversa nova?', 'Start a new chat?')}
               text={t('A Lumi vai esquecer o contexto desta conversa. Os gastos registrados continuam salvos.',
                 'Lumi will forget the context of this chat. Your saved transactions stay saved.')}
               onCancel={() => setConfirmReset(false)} onConfirm={newConversation} />
    </div>
  );
}

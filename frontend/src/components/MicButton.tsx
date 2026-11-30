import type { RecorderState } from '../hooks/useRecorder';
import { tr } from '../i18n/language';

interface Props {
  state: RecorderState;
  seconds: number;
  maxSeconds: number;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
}

export function MicButton({ state, seconds, maxSeconds, disabled, onStart, onStop }: Props) {
  if (state === 'unsupported') {
    return <p className="muted small">{tr('Seu navegador não grava áudio. Use o Chrome ou o Edge, em localhost ou https. Você ainda pode enviar um arquivo de áudio.', "Your browser can't record audio. Use Chrome or Edge, on localhost or https. You can still send an audio file.")}</p>;
  }
  if (state === 'denied') {
    return <p className="error small">{tr('Permissão do microfone negada. Libere no cadeado da barra de endereço e tente de novo.', 'Microphone permission denied. Allow it in the padlock in the address bar and try again.')}</p>;
  }
  const recording = state === 'recording';
  return (
    <div className="mic-wrap">
      <button
        type="button"
        className={recording ? 'mic recording' : 'mic'}
        onClick={recording ? onStop : onStart}
        disabled={disabled}
        aria-pressed={recording}
        aria-label={recording ? tr('parar gravação', 'stop recording') : tr('gravar áudio', 'record audio')}
      >
        {recording ? '■' : '🎙️'}
      </button>
      <span className="mic-hint">
        {recording ? (
          <>
            <span className="rec-dot" /> {tr('gravando…', 'recording…')} <b>{seconds}s</b> / {maxSeconds}s · {tr('toque para enviar', 'tap to send')}
          </>
        ) : (
          tr('toque e fale, ex.: "gastei 30 reais na farmácia"', 'tap and talk, e.g. "I spent 30 dollars at the pharmacy"')
        )}
      </span>
    </div>
  );
}

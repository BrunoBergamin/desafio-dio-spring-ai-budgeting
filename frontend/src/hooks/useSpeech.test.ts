import { describe, expect, it } from 'vitest';
import { pickVoice } from './useSpeech';

const voice = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;

describe('pickVoice', () => {
  const voices = [
    voice('Microsoft Maria - Portuguese (Brazil)', 'pt-BR'),
    voice('Microsoft Francisca Online (Natural) - Portuguese (Brazil)', 'pt-BR'),
    voice('Google US English', 'en-US'),
    voice('Microsoft David - English (United States)', 'en-US'),
    voice('Microsoft Aria Online (Natural) - English (United States)', 'en-US'),
  ];

  it('prefere a voz natural do idioma', () => {
    expect(pickVoice(voices, 'pt-BR')?.name).toContain('Francisca');
    expect(pickVoice(voices, 'en-US')?.name).toContain('Aria');
  });

  it('aceita outra variante do idioma quando a exata não existe', () => {
    expect(pickVoice([voice('Joana', 'pt-PT')], 'pt-BR')?.name).toBe('Joana');
  });

  it('não escolhe nada quando o idioma não tem voz', () => {
    expect(pickVoice([voice('Thomas', 'fr-FR')], 'en-US')).toBeUndefined();
  });
});

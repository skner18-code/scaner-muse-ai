import { VOICE_STYLE_OPTIONS } from '../data/models';
import type { VoiceStyleId } from '../types';

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function cleanTextForSpeech(rawText: string): string {
  return rawText
    .replace(/```[\s\S]*?```/g, ' bloque de código ')
    .replace(/[#*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickSpanishVoice(style: VoiceStyleId): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const esMxVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es-mx'));
  const esAnyVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  const pool = esMxVoices.length > 0 ? esMxVoices : esAnyVoices.length > 0 ? esAnyVoices : voices;
  if (pool.length === 0) return null;

  const maleHints = [
    'male',
    'hombre',
    'jorge',
    'diego',
    'carlos',
    'pablo',
    'enrique',
    'raul',
    'miguel',
    'alonso',
    'juan',
    'mateo',
    'andres',
    'antonio',
  ];
  const femaleHints = [
    'female',
    'mujer',
    'paulina',
    'monica',
    'sabina',
    'helena',
    'laura',
    'lucia',
    'sofia',
    'paloma',
    'dalia',
    'valeria',
    'elena',
    'carmen',
    'maria',
  ];

  const allSpanish = esAnyVoices.length > 0 ? esAnyVoices : pool;

  if (style === 'hombre-grave' || style === 'hombre-natural') {
    const maleInPool = pool.find((v) => maleHints.some((h) => v.name.toLowerCase().includes(h)));
    if (maleInPool) return maleInPool;
    const maleInSpanish = allSpanish.find((v) =>
      maleHints.some((h) => v.name.toLowerCase().includes(h))
    );
    if (maleInSpanish) return maleInSpanish;
    return style === 'hombre-grave' ? pool[0] : pool[Math.min(1, pool.length - 1)];
  }

  // 'mujer'
  const femaleInPool = pool.find((v) => femaleHints.some((h) => v.name.toLowerCase().includes(h)));
  if (femaleInPool) return femaleInPool;
  const femaleInSpanish = allSpanish.find((v) =>
    femaleHints.some((h) => v.name.toLowerCase().includes(h))
  );
  if (femaleInSpanish) return femaleInSpanish;

  return allSpanish[allSpanish.length - 1] || pool[0];
}

export function speakSpanish(
  rawText: string,
  style: VoiceStyleId,
  callbacks?: { onEnd?: () => void; onError?: () => void }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onError?.();
    return false;
  }
  const cleaned = cleanTextForSpeech(rawText);
  if (!cleaned) {
    callbacks?.onEnd?.();
    return false;
  }

  window.speechSynthesis.cancel();
  const preset = VOICE_STYLE_OPTIONS.find((v) => v.id === style) || VOICE_STYLE_OPTIONS[1];
  const utterance = new SpeechSynthesisUtterance(cleaned.slice(0, 1800));
  const selectedVoice = pickSpanishVoice(style);
  if (selectedVoice) {
    utterance.voice = selectedVoice;
    utterance.lang = selectedVoice.lang || 'es-MX';
  } else {
    utterance.lang = 'es-MX';
  }
  utterance.pitch = preset.pitch;
  utterance.rate = preset.rate;
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

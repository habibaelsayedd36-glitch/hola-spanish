// أدوات الصوت: النطق (TTS)، المؤثرات، والتعرف على الكلام

export type Settings = { sfx: boolean; voice: boolean; slow: boolean };

const KEY = "hola_settings_v1";
let settings: Settings = { sfx: true, voice: true, slow: false };

export function loadSettings(): Settings {
  if (typeof window === "undefined") return settings;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) settings = { ...settings, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    // ignore
  }
  return settings;
}

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeSettings(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function settingsSnapshot(): Settings {
  return settings;
}

export function settingsServerSnapshot(): Settings {
  return { sfx: true, voice: true, slow: false };
}

export function saveSettings(next: Settings): void {
  settings = next;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") loadSettings();

export function getSettings(): Settings {
  return settings;
}

let cachedVoice: SpeechSynthesisVoice | null = null;
let voiceVariant: "es" | "latam" = "es";

/** يحدّد اللهجة المفضّلة للنطق: إسبانيا أو أمريكا اللاتينية */
export function setVoiceVariant(v: "es" | "latam"): void {
  if (voiceVariant === v) return;
  voiceVariant = v;
  cachedVoice = null;
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const es = voices.filter((v) => v.lang.toLowerCase().startsWith("es"));
  if (!es.length) return null;
  const spain = voiceVariant === "es";
  const score = (v: SpeechSynthesisVoice) => {
    const latam = /^es-(MX|US|AR|CO|CL|PE|VE|UY|EC|GT|CR|PA|DO|PR)/i.test(v.lang);
    const base = v.lang === "es-ES" ? (spain ? 4 : 1) : latam ? (spain ? 2 : 4) : 1;
    return base + (/google|natural|premium|enhanced|paulina|monica|jorge/i.test(v.name) ? 1 : 0);
  };
  return [...es].sort((a, b) => score(b) - score(a))[0];
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = pickVoice();
  };
}

export function hasVoice(): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return (cachedVoice ?? pickVoice()) !== null;
}

export function speak(
  text: string,
  opts: { rate?: number; pitch?: number; onEnd?: () => void; force?: boolean } = {},
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  if (!settings.voice && !opts.force) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = cachedVoice ?? pickVoice();
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else {
      u.lang = "es-ES";
    }
    u.rate = opts.rate ?? (settings.slow ? 0.62 : 0.92);
    u.pitch = opts.pitch ?? 1;
    if (opts.onEnd) {
      u.onend = opts.onEnd;
      u.onerror = opts.onEnd;
    }
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

/** نطق شرح المدرّس باللغة المطلوبة باستخدام أصوات الجهاز المتاحة. */
export function speakInLanguage(
  text: string,
  lang: "ar-EG" | "es-ES",
  onEnd?: () => void,
  onStart?: () => void,
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    // Cancel only the previous lesson utterance. Ignore the browser's
    // "interrupted" error from that cancellation so it cannot start a
    // second narration or cut the current one short.
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const prefix = lang.split("-")[0].toLowerCase();
    const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    // Prefer a voice that actually matches the requested language/locale.
    // Some iOS devices expose only a generic Arabic voice; never substitute an
    // unrelated language voice just because its name contains "Natural".
    const exactLocale = candidates.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
    const localeMatch = exactLocale.length ? exactLocale : candidates;
    const quality = (v: SpeechSynthesisVoice) =>
      (/natural|enhanced|premium|neural|siri/i.test(v.name) ? 4 : 0) +
      (/google|microsoft/i.test(v.name) ? 2 : 0) +
      (v.default ? 1 : 0);
    const voice = [...localeMatch].sort((a, b) => quality(b) - quality(a))[0];
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? lang;
    // Slightly quicker, warmer delivery avoids the slow, flat "robot narrator" sound.
    utterance.rate = lang === "ar-EG" ? 0.98 : 0.9;
    utterance.pitch = lang === "ar-EG" ? 1.12 : 1.06;
    utterance.volume = 1;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onEnd?.();
    };
    utterance.onstart = () => onStart?.();
    utterance.onend = finish;
    utterance.onerror = (event) => {
      const error = (event as SpeechSynthesisErrorEvent).error;
      if (error !== "interrupted" && error !== "canceled") finish();
    };
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function speakSlow(text: string, onEnd?: () => void): boolean {
  return speak(text, { rate: 0.6, onEnd, force: true });
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export type Sfx = "correct" | "wrong" | "complete" | "click" | "flip";

export function sfx(kind: Sfx): void {
  if (!settings.sfx) return;
  const c = ac();
  if (!c) return;
  const now = c.currentTime;
  const tone = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType = "sine",
    gain = 0.12,
  ) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, now + start);
    g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(now + start);
    o.stop(now + start + dur + 0.02);
  };
  switch (kind) {
    case "correct":
      tone(660, 0, 0.12, "triangle");
      tone(990, 0.09, 0.24, "triangle");
      break;
    case "wrong":
      tone(220, 0, 0.18, "sawtooth", 0.07);
      tone(170, 0.12, 0.26, "sawtooth", 0.07);
      break;
    case "complete":
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.32, "triangle", 0.12));
      break;
    case "click":
      tone(520, 0, 0.05, "sine", 0.05);
      break;
    case "flip":
      tone(400, 0, 0.07, "sine", 0.06);
      break;
  }
}

type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export function isSpeechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return typeof w.SpeechRecognition === "function" ||
    typeof w.webkitSpeechRecognition === "function";
}

export function listenOnce(
  onResult: (alternatives: string[]) => void,
  onError: (msg: string) => void,
  onEnd?: () => void,
): { stop: () => void } | null {
  if (typeof window === "undefined") {
    onError("الميكروفون متاح بعد فتح التطبيق في متصفح.");
    onEnd?.();
    return null;
  }
  const w = window as unknown as Record<string, new () => RecognitionLike>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (typeof Ctor !== "function") {
    onError("المتصفح ده مش بيوفر تحويل الكلام لنص. على iPhone ممكن تستخدمي الإملاء من لوحة المفاتيح، أو تفتحي التطبيق في متصفح بيدعم التعرف على الصوت.");
    onEnd?.();
    return null;
  }
  const r = new Ctor();
  r.lang = "es-ES";
  r.continuous = false;
  r.interimResults = false;
  r.maxAlternatives = 5;
  let got = false;
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd?.();
  };
  r.onresult = (e) => {
    const last = e.results[e.results.length - 1];
    if (!last) return;
    got = true;
    const alternatives: string[] = [];
    for (let i = 0; i < last.length; i++) {
      const transcript = last[i]?.transcript?.trim();
      if (transcript) alternatives.push(transcript);
    }
    if (alternatives.length) onResult(alternatives);
  };
  r.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      onError("صلاحية الميكروفون مرفوضة. افتحي إعدادات الموقع واسمحي باستخدام الميكروفون.");
    } else if (e.error === "audio-capture") {
      onError("مش لاقي ميكروفون شغال. اتأكدي إن الميكروفون مش مستخدم في تطبيق تاني.");
    } else if (e.error === "network") {
      onError("خدمة التعرف على الكلام مش متاحة دلوقتي. اتأكدي من الإنترنت وجربي تاني.");
    } else if (e.error !== "aborted" && e.error !== "no-speech") {
      onError("حصلت مشكلة أثناء سماعك. جرّبي تاني واتكلمي قريب من الميكروفون.");
    }
  };
  r.onend = () => {
    if (!got) onError("ما وصلنيش كلام. اتكلمي بعد ما يظهر مؤشر الاستماع، وتأكدي من صلاحية الميكروفون.");
    finish();
  };
  try {
    r.start();
  } catch {
    onError("المتصفح رفض تشغيل الميكروفون. اسمحي بالصلاحية وجربي تاني.");
    finish();
    return null;
  }
  return { stop: () => { try { r.abort(); } finally { finish(); } } };
}

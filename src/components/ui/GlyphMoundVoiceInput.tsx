import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Send, X } from 'lucide-react';

export type GlyphMoundVariant = 'glyph' | 'dots';

export interface GlyphMoundVoiceInputProps {
  /** "glyph": the mound is drawn in shimmering monospace characters. "dots": a dot matrix whose dot size follows the level. */
  variant?: GlyphMoundVariant;
  /** The words the input "hears". They fly out of the mound and land in order. Split on ordinary spaces only, so a no-break space keeps two words together. */
  phrase?: string;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** Shown from the tap until the first word lands. */
  listeningLabel?: string;
  /** Loop the whole take (tap, dictate, think, clear) without interaction. */
  autoPlay?: boolean;
  /** Start a single take immediately on mount (ideal when triggered from a voice button). */
  autoStart?: boolean;
  /** Render directly as an embedded full-width composer card without a full-height stage wrapper. */
  embedded?: boolean;
  /** Match the host workspace's dark or light theme. */
  isDarkTheme?: boolean;
  /** Height of the stage the card is centred in (when not embedded). */
  height?: string | number;
  className?: string;
  /** Called once a take finishes, with the full transcript. */
  onTranscript?: (text: string) => void;
  /** Called when the user clicks Send after transcription finishes (embedded mode). */
  onSendTranscript?: (text: string) => void;
  /** Called when the user closes voice mode to return to the text composer (embedded mode). */
  onClose?: () => void;
}

type Phase = 'idle' | 'listening' | 'thinking' | 'done' | 'clearing';

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

// #region timeline
export const T = {
  firstWord: 1.4,
  perWord: 0.3,
  flight: 0.62,
  resolve: 0.5,
  thinkAfter: 0.3,
  think: 2.3,
  hold: 3.1,
  clearStagger: 0.02,
  clearDur: 0.4,
  emptyGap: 0.45,
  restBeforeTap: 1.0,
};

export interface Timeline {
  preClear: boolean;
  tap: number;
  spawns: number[];
  /** When the mound starts to sink: it settles while the last words are still in flight. */
  fall: number;
  think: number;
  done: number;
  clear: number;
  placeholder: number;
  next: number;
}

export function clearSpan(words: number) {
  return Math.max(0, words - 1) * T.clearStagger + T.clearDur;
}

export function makeTimeline(
  words: number,
  tap: number,
  preClear: boolean,
  loop: boolean
): Timeline {
  const spawns = Array.from(
    { length: words },
    (_, i) => tap + T.firstWord + i * T.perWord
  );
  const last = spawns[spawns.length - 1] ?? tap + T.firstWord;
  const think = last + T.thinkAfter;
  const done = think + T.think;
  const clear = loop ? done + T.hold : Infinity;
  const placeholder = clear + clearSpan(words) + T.emptyGap;
  return {
    preClear,
    tap,
    spawns,
    fall: think - 0.9,
    think,
    done,
    clear,
    placeholder,
    next: placeholder + T.restBeforeTap,
  };
}

export function phaseAt(tl: Timeline, t: number): Phase {
  if (t < tl.tap) return tl.preClear ? 'clearing' : 'idle';
  if (t < tl.think) return 'listening';
  if (t < tl.done) return 'thinking';
  if (t < tl.clear) return 'done';
  if (t < tl.placeholder) return 'clearing';
  return 'idle';
}

/** Squeeze the words still to come into a quick burst (the user pressed stop). */
export function stopEarly(tl: Timeline, t: number, loop: boolean): Timeline {
  if (t < tl.tap || t >= tl.think) return tl;
  const spawns = tl.spawns.map((s, i) => {
    if (s <= t) return s;
    const k = tl.spawns.slice(0, i).filter((x) => x > t).length;
    return t + 0.05 + k * 0.07;
  });
  const last = spawns[spawns.length - 1] ?? t + 0.05;
  const think = Math.max(t + 0.05, last + 0.15);
  const done = think + T.think;
  const clear = loop ? done + T.hold : Infinity;
  const placeholder = clear + clearSpan(spawns.length) + T.emptyGap;
  return {
    ...tl,
    spawns,
    fall: Math.min(tl.fall, t),
    think,
    done,
    clear,
    placeholder,
    next: placeholder + T.restBeforeTap,
  };
}
// #endregion

// Cheap stable hash noise in [0, 1) for per-cell flicker.
const hn = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

// Character tiers by level, densest last.
const TIER_FAINT = ".,:;~-=+'";
const TIER_LOW = '()/|1?ijltfrxvnuczj';
const TIER_MID = 'JUYXCLQ0Zmwqpdbkhao';
const TIER_HIGH = '*#%&8$BMW@';

function pickChar(v: number) {
  const tier =
    v < 0.12
      ? TIER_FAINT
      : v < 0.38
      ? TIER_LOW
      : v < 0.62
      ? TIER_MID
      : TIER_HIGH;
  return tier[(Math.random() * tier.length) | 0];
}

interface Particle {
  word: number;
  born: number;
  dur: number;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  size: number;
}

export function GlyphMoundVoiceInput({
  variant = 'glyph',
  phrase = 'Show active schedule delays across operations, then highlight pending approvals blocking milestones.',
  placeholder = 'Tap the mic and speak',
  listeningLabel = 'Listening…',
  autoPlay = false,
  autoStart = false,
  embedded = false,
  isDarkTheme = false,
  height = '100svh',
  className = '',
  onTranscript,
  onSendTranscript,
  onClose,
}: GlyphMoundVoiceInputProps) {
  const [livePhrase, setLivePhrase] = useState<string | null>(null);
  const activePhrase = livePhrase && livePhrase.trim().length > 0 ? livePhrase : phrase;
  const words = useMemo(
    () => activePhrase.trim().split(/[ \t\r\n]+/).filter(Boolean),
    [activePhrase]
  );

  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const idlePhRef = useRef<HTMLSpanElement>(null);
  const listenPhRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);

  // Mutable engine state lives in one ref so the rAF loop never re-renders.
  const eng = useRef({
    clock: 0,
    tl: null as Timeline | null,
    t0: 0,
    spawned: 0,
    particles: [] as Particle[],
    chars: [] as string[],
    color: isDarkTheme ? '236,246,248' : '18,42,48',
    dark: isDarkTheme,
    phase: 'idle' as Phase,
    seconds: -1,
    reported: false,
    reduced: false,
  });

  const propsRef = useRef({ autoPlay, onTranscript, words, variant, isDarkTheme });
  propsRef.current = { autoPlay, onTranscript, words, variant, isDarkTheme };

  const stopSpeechCapture = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
  }, []);

  const startSpeechCapture = useCallback(() => {
    if (typeof window === 'undefined') return;
    stopSpeechCapture();
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionAPI =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return;

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let spoken = '';
        for (let i = 0; i < event.results.length; i += 1) {
          spoken += event.results[i][0]?.transcript ?? '';
        }
        const cleaned = spoken.trim();
        if (cleaned) {
          setLivePhrase(cleaned);
        }
      };

      recognition.onerror = () => {
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
    }
  }, [stopSpeechCapture]);

  const begin = useCallback(
    (preClear: boolean, tap: number) => {
      const e = eng.current;
      e.t0 = e.clock;
      e.tl = makeTimeline(
        propsRef.current.words.length,
        tap,
        preClear,
        propsRef.current.autoPlay
      );
      e.spawned = 0;
      e.particles = [];
      e.reported = false;
      startSpeechCapture();
    },
    [startSpeechCapture]
  );

  // Fresh take when autoPlay/autoStart mounts or phrase changes before live capture
  const hasAutoStartedRef = useRef(false);
  useEffect(() => {
    if (autoPlay) {
      begin(false, 0.55);
    } else if (autoStart && !hasAutoStartedRef.current) {
      hasAutoStartedRef.current = true;
      begin(false, 0.08);
    } else if (!autoStart) {
      eng.current.tl = null;
    }
  }, [autoPlay, autoStart, begin]);

  // If live voice capture supplies new words mid-take, extend spawns smoothly
  useEffect(() => {
    const e = eng.current;
    if (!e.tl || !livePhrase) return;
    const t = e.clock - e.t0;
    const ph = phaseAt(e.tl, t);
    if (ph === 'listening' || ph === 'thinking') {
      const count = words.length;
      e.spawned = Math.min(e.spawned, count);
      wordRefs.current.length = count;
      const spawns = Array.from(
        { length: count },
        (_, i) => e.tl!.tap + Math.min(T.firstWord, 0.45) + i * 0.16
      );
      const last = spawns[spawns.length - 1] ?? t + 0.1;
      const think = Math.max(t + 0.25, last + T.thinkAfter);
      const done = think + 1.15;
      e.tl = {
        ...e.tl,
        spawns,
        fall: Math.max(e.tl.tap, think - 0.65),
        think,
        done,
        clear: propsRef.current.autoPlay ? done + T.hold : Infinity,
      };
    }
  }, [livePhrase, words.length]);

  useEffect(() => {
    return () => {
      stopSpeechCapture();
    };
  }, [stopSpeechCapture]);

  const onPress = () => {
    const e = eng.current;
    const t = e.clock - e.t0;
    const p = e.tl ? phaseAt(e.tl, t) : 'idle';
    if (p === 'listening' && e.tl) {
      stopSpeechCapture();
      e.tl = stopEarly(e.tl, t, propsRef.current.autoPlay);
      return;
    }
    if (p === 'thinking') return;
    const hasText = p === 'done' || p === 'clearing';
    setLivePhrase(null);
    begin(
      hasText,
      hasText ? clearSpan(propsRef.current.words.length) + 0.25 : 0.12
    );
  };

  useEffect(() => {
    const card = cardRef.current;
    const canvas = canvasRef.current;
    if (!card || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const e = eng.current;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    e.reduced = mq.matches;
    const onMq = () => {
      e.reduced = mq.matches;
    };
    mq.addEventListener?.('change', onMq);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let resizeRaf = 0;
    const applyResize = () => {
      const r = card.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    applyResize();
    const scheduleResize = () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(applyResize);
    };
    const ro = new ResizeObserver(scheduleResize);
    ro.observe(card);

    // Sync grain ink color and bloom blend mode to active workspace theme.
    const readColor = () => {
      const dark = propsRef.current.isDarkTheme;
      e.dark = dark;
      e.color = dark ? '236,246,248' : '18,42,48';
    };
    readColor();

    let visible = true;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
    });
    io.observe(card);

    let raf = 0;
    let last = performance.now();
    let frame = 0;

    const moundCentre = (t: number) =>
      w *
      (0.52 + 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3 + 1));

    const shape = (x: number, t: number, still: boolean) => {
      const c = still ? w * 0.52 : moundCentre(t);
      const dx = Math.abs(x - c) / (w * 0.33);
      const tri = dx < 1 ? (1 - dx) ** 1.15 : 0;
      const gau = Math.exp(-(((x - c) / (w * 0.15)) ** 2));
      const so = still ? w * 0.08 : w * 0.1 * Math.sin(t * 1.3 + 1);
      const sec = 0.3 * Math.exp(-(((x - c - so) / (w * 0.06)) ** 2));
      const so2 = still ? -w * 0.12 : -w * 0.14 * Math.sin(t * 0.7 + 2);
      const third = still
        ? 0
        : 0.22 *
          Math.max(0, Math.sin(t * 1.9)) *
          Math.exp(-(((x - c - so2) / (w * 0.05)) ** 2));
      const loud = still
        ? 1
        : 0.7 +
          0.22 *
            (0.5 + 0.5 * Math.sin(t * 8.3)) *
            (0.5 + 0.5 * Math.sin(t * 2.9 + 1)) +
          0.08 * Math.sin(t * 11.3 + x * 0.035);
      return ((0.6 * tri + 0.4 * gau + sec + third) / 1.05) * loud;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      e.clock += dt;
      frame += 1;
      readColor();

      const {
        autoPlay: loop,
        words: ws,
        variant: v,
        onTranscript: report,
      } = propsRef.current;
      let tl = e.tl;
      let t = e.clock - e.t0;
      if (tl && loop && t >= tl.next) {
        begin(false, 0);
        tl = e.tl;
        t = 0;
      }

      const ph: Phase = tl ? phaseAt(tl, t) : 'idle';
      if (ph !== e.phase) {
        e.phase = ph;
        setPhase(ph);
        if (ph === 'done' && !e.reported) {
          e.reported = true;
          stopSpeechCapture();
          report?.(ws.join(' '));
        }
      }
      const secs =
        tl && ph === 'listening' ? Math.floor(Math.max(0, t - tl.tap)) : 0;
      if (secs !== e.seconds) {
        e.seconds = secs;
        setSeconds(secs);
      }

      const reduced = e.reduced;

      // ---- DOM: placeholders, words, button press ----------------------
      const idleOp = !tl
        ? 1
        : t < tl.tap
        ? tl.preClear
          ? 0
          : 1 - smooth((t - (tl.tap - 0.12)) / 0.12)
        : smooth((t - tl.placeholder) / 0.4);
      const firstSpawn = tl ? tl.spawns[0] ?? tl.think : 0;
      const listenOp =
        tl && t >= tl.tap && t < tl.think + 0.3
          ? smooth((t - tl.tap - 0.12) / 0.15) *
            (1 - smooth((t - firstSpawn - 0.05) / 0.3))
          : 0;
      if (idlePhRef.current) idlePhRef.current.style.opacity = String(idleOp);
      if (listenPhRef.current)
        listenPhRef.current.style.opacity = String(listenOp);

      for (let i = 0; i < ws.length; i += 1) {
        const el = wordRefs.current[i];
        if (!el) continue;
        let op = 0;
        let blur = 0;
        let lift = 0;
        if (tl) {
          if (t < tl.tap) {
            if (tl.preClear) {
              const c = clamp01((t - i * T.clearStagger) / T.clearDur);
              op = 1 - c;
              blur = 6 * c;
            }
          } else if (t >= tl.clear) {
            const c = clamp01(
              (t - tl.clear - i * T.clearStagger) / T.clearDur
            );
            op = 1 - smooth(c);
            blur = 6 * c;
            lift = -3 * smooth(c);
          } else {
            const spawnT = tl.spawns[i] ?? tl.tap;
            const land = spawnT + (reduced ? 0 : T.flight);
            const p = clamp01((t - land + 0.1) / T.resolve);
            op = reduced ? smooth(p * 2) : p <= 0 ? 0 : 0.3 + 0.7 * smooth(p);
            blur = reduced ? 0 : 7 * (1 - smooth(p));
          }
        }
        el.style.opacity = op.toFixed(3);
        el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
        el.style.transform =
          lift < -0.05 ? `translateY(${lift.toFixed(2)}px)` : '';
      }

      if (buttonRef.current && tl && !reduced) {
        const k = Math.exp(-(((t - tl.tap) / 0.07) ** 2));
        buttonRef.current.style.transform =
          k > 0.01 ? `scale(${(1 - 0.08 * k).toFixed(3)})` : '';
      }

      // ---- Canvas -----------------------------------------------------
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!tl || w === 0) return;

      let env = 0;
      if (t >= tl.tap && t < tl.done) {
        env =
          smooth((t - tl.tap - 0.05) / 1.0) *
          (1 - 0.76 * smooth((t - tl.fall) / 1.1));
      } else if (t >= tl.done) {
        env = 0.24 * (1 - smooth((t - tl.done) / 0.6));
      }

      const col = e.color;
      const still = reduced;
      const base = h - 6;

      if (env > 0.005) {
        if (v === 'glyph') {
          const cw = 5.0;
          const rh = 7.6;
          const cols = Math.floor((w - 8) / cw);
          const x0 = (w - cols * cw) / 2;
          const rows = 12;
          if (e.chars.length !== cols * rows) {
            e.chars = new Array(cols * rows).fill('');
          }
          ctx.font =
            '500 7.8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const c = still ? w * 0.52 : moundCentre(t);
          for (let ci = 0; ci < cols; ci += 1) {
            const x = x0 + (ci + 0.5) * cw;
            const hp = env * 62 * shape(x, t, still);
            const floor = env * Math.exp(-(((x - c) / (w * 0.33)) ** 8));
            for (let r = 0; r < rows; r += 1) {
              const yc = r * rh + rh / 2;
              const d = hp - yc;
              let lv =
                d > 0 ? clamp01(d / (30 * Math.max(0.45, env)) + 0.3) : -1;
              if (r === 0 && floor > 0.2) lv = Math.max(lv, 0.18 + 0.3 * floor);
              let alpha: number;
              if (lv < 0) {
                if (d < -14 || still || Math.abs(x - c) > w * 0.34) continue;
                const idx = ci * rows + r;
                const seed =
                  Math.sin(idx * 12.9898 + Math.floor(t * 9) * 78.233) *
                  43758.5453;
                if (seed - Math.floor(seed) > 0.1 * env) continue;
                lv = 0.05;
                alpha = 0.32 * env;
              } else {
                const n = still ? 0.7 : hn(ci, r, Math.floor(t * 12));
                if (r > 0 && n < 0.1 * (1 - lv)) continue;
                lv = clamp01(lv * (0.75 + 0.4 * n));
                alpha = (0.22 + 0.78 * lv) * Math.min(1, env * 3);
              }
              const idx = ci * rows + r;
              if (!e.chars[idx] || (!still && Math.random() < 0.32)) {
                e.chars[idx] = pickChar(lv);
              }
              ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
              ctx.fillText(e.chars[idx], x, base - yc + 2);
            }
          }
        } else {
          const pitch = 4.8;
          const cols = Math.floor((w - 8) / pitch);
          const x0 = (w - cols * pitch) / 2;
          const rows = 18;
          const c = still ? w * 0.52 : moundCentre(t);
          for (let ci = 0; ci < cols; ci += 1) {
            const x = x0 + (ci + 0.5) * pitch;
            const hp = env * 62 * shape(x, t, still);
            const floor = env * Math.exp(-(((x - c) / (w * 0.33)) ** 8));
            for (let r = 0; r < rows; r += 1) {
              const yc = r * pitch + pitch / 2;
              const d = hp - yc;
              let lv =
                d > 0 ? clamp01(d / (30 * Math.max(0.45, env)) + 0.12) : -1;
              if (r === 0 && floor > 0.2) {
                lv = Math.max(
                  lv,
                  0.1 + 0.35 * floor * (0.6 + 0.4 * Math.sin(ci * 1.7 + t * 6))
                );
              }
              let rad: number;
              let alpha: number;
              if (lv < 0) {
                if (d < -10 || still || Math.abs(x - c) > w * 0.34) continue;
                const seed =
                  Math.sin((ci * rows + r) * 12.9898 + Math.floor(t * 9) * 78.233) *
                  43758.5453;
                if (seed - Math.floor(seed) > 0.12 * env) continue;
                rad = 0.5;
                alpha = 0.35 * env;
              } else {
                const n = still ? 0.7 : hn(ci, r, Math.floor(t * 12));
                if (r > 0 && n < 0.34 * (1 - lv)) continue;
                const q = clamp01(lv * (0.3 + 0.95 * n));
                rad = 0.45 + 1.75 * q ** 1.25;
                alpha = (0.3 + 0.7 * q) * Math.min(1, env * 3);
              }
              ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(x, base - yc + 2, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // ---- Particles: peel off the mound and stream to the word ---------
      if (!reduced) {
        while (e.spawned < ws.length && t >= (tl.spawns[e.spawned] ?? Infinity)) {
          const i = e.spawned;
          e.spawned += 1;
          const el = wordRefs.current[i];
          if (!el) continue;
          const cr = card.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          const tx = r.left - cr.left;
          const ty = r.top - cr.top + r.height / 2;
          const n = Math.min(30, 14 + Math.round(ws[i].length * 2));
          const c = moundCentre(t);
          for (let k = 0; k < n; k += 1) {
            const sx = c + (Math.random() - 0.5) * w * 0.13;
            const sy = base - env * 62 * shape(sx, t, false) + 4;
            const x1 = tx + Math.random() * r.width;
            const y1 = ty + (Math.random() - 0.5) * r.height * 0.7;
            e.particles.push({
              word: i,
              born: (tl.spawns[i] ?? t) + Math.random() * 0.3,
              dur: 0.42 + Math.random() * 0.22,
              x0: sx,
              y0: sy,
              cx: (sx + x1) / 2 + (Math.random() - 0.3) * 50,
              cy: Math.min(sy, y1) - 6 - Math.random() * 26,
              x1,
              y1,
              size:
                v === 'glyph'
                  ? 1.5 + Math.random() * 1.1
                  : 0.9 + Math.random() * 0.8,
            });
          }
        }

        const at = (p: Particle, u: number) => {
          const q = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
          const a = 1 - q;
          return [
            a * a * p.x0 + 2 * a * q * p.cx + q * q * p.x1,
            a * a * p.y0 + 2 * a * q * p.cy + q * q * p.y1,
          ];
        };
        const keep: Particle[] = [];
        for (const p of e.particles) {
          const age = t - p.born;
          if (age < 0) {
            keep.push(p);
            continue;
          }
          const u = age / p.dur;
          if (u > 1.45) continue;
          keep.push(p);
          const fade = u <= 1 ? 1 : 1 - (u - 1) / 0.45;
          const [x, y] = at(p, Math.min(1, u));
          const jx = u > 1 ? (Math.random() - 0.5) * 1.6 : 0;
          const jy = u > 1 ? (Math.random() - 0.5) * 1.6 : 0;
          if (u > 0.04 && u < 1) {
            const [bx, by] = at(p, Math.max(0, u - 0.07));
            const g = ctx.createLinearGradient(bx, by, x, y);
            g.addColorStop(0, `rgba(${col},0)`);
            g.addColorStop(1, `rgba(${col},${(0.4 * fade).toFixed(3)})`);
            ctx.strokeStyle = g;
            ctx.lineWidth = p.size * 0.7;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(x, y);
            ctx.stroke();
          }
          ctx.fillStyle = `rgba(${col},${(0.95 * fade).toFixed(3)})`;
          if (v === 'glyph') {
            ctx.fillRect(
              x + jx - p.size / 2,
              y + jy - p.size / 2,
              p.size,
              p.size
            );
          } else {
            ctx.beginPath();
            ctx.arc(x + jx, y + jy, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        e.particles = keep;
      }

      // ---- Glow: one blurred copy of the frame on top --------------------
      if ('filter' in ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = e.dark ? 'lighter' : 'source-over';
        ctx.globalAlpha = e.dark ? 0.7 : 0.22;
        ctx.filter = `blur(${(3 * dpr).toFixed(1)}px)`;
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener?.('change', onMq);
    };
  }, [begin, stopSpeechCapture]);

  const live = phase === 'listening' || phase === 'thinking';
  const statusRef = useRef('0:00');
  if (phase === 'thinking') statusRef.current = 'thinking';
  else if (phase === 'listening') {
    statusRef.current = `0:${String(Math.min(59, seconds)).padStart(2, '0')}`;
  }
  const status = statusRef.current;
  const label =
    phase === 'listening'
      ? 'Stop dictation'
      : phase === 'thinking'
      ? 'Transcribing'
      : 'Start dictation';

  const icon = (on: boolean) =>
    `absolute inset-0 grid place-items-center transition-[opacity,transform] motion-reduce:transition-none ${
      on
        ? 'opacity-100 scale-100 duration-200 delay-[120ms]'
        : 'opacity-0 scale-75 duration-[140ms] delay-0'
    }`;

  const fgColor = isDarkTheme ? '#EEF3F5' : '#171B1E';
  const mutedColor = isDarkTheme ? '#8E9DA6' : '#647178';
  const dotColor = isDarkTheme ? '#5EEAD4' : '#0F766E';
  const wordsColor = isDarkTheme
    ? 'rgba(238, 243, 245, 0.94)'
    : 'rgba(23, 27, 30, 0.92)';
  const cardBackground = isDarkTheme
    ? 'rgba(18, 27, 34, 0.88)'
    : 'rgba(255, 255, 255, 0.93)';
  const cardBoxShadow = isDarkTheme
    ? 'inset 0 1px 0 rgba(255,255,255,0.09), 0 0 0 1px rgba(255,255,255,0.09), 0 24px 48px -16px rgba(0,0,0,0.48)'
    : 'inset 0 1px 0 rgba(255,255,255,0.95), 0 0 0 1px rgba(215,227,225,0.9), 0 14px 38px -14px rgba(24,58,68,0.12)';
  const actionBtnBg = isDarkTheme
    ? 'rgba(255, 255, 255, 0.13)'
    : 'rgba(15, 118, 110, 0.11)';
  const actionBtnShadow = isDarkTheme
    ? 'inset 0 1px 0 rgba(255,255,255,0.12)'
    : '0 0 0 1px rgba(15,118,110,0.14)';

  const tokenStyle: CSSProperties = {
    '--color-background': isDarkTheme ? '#0B1318' : '#FFFFFF',
    '--color-foreground': fgColor,
    '--color-muted-foreground': mutedColor,
    colorScheme: isDarkTheme ? 'dark' : 'light',
  } as CSSProperties;

  const cardNode = (
    <div
      ref={cardRef}
      className="relative w-full overflow-hidden backdrop-blur-xl transition-colors duration-200"
      style={{
        ...tokenStyle,
        maxWidth: embedded ? '100%' : 440,
        height: embedded ? 148 : 136,
        color: fgColor,
        borderRadius: embedded ? 20 : 22,
        background: cardBackground,
        boxShadow: cardBoxShadow,
      }}
    >
      <div
        className="absolute select-none"
        style={{
          left: 20,
          top: 16,
          right: embedded ? 112 : 92,
          fontSize: 14.5,
          lineHeight: '20.5px',
          maxHeight: 82,
          overflow: 'hidden',
        }}
        aria-live="polite"
      >
        <span
          ref={idlePhRef}
          aria-hidden={phase !== 'idle'}
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap"
          style={{ opacity: 1, color: mutedColor }}
        >
          {placeholder}
        </span>
        <span
          ref={listenPhRef}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap"
          style={{ opacity: 0, color: mutedColor }}
        >
          {listeningLabel}
        </span>
        <p className="relative m-0" style={{ color: wordsColor }}>
          {words.map((wd, i) => (
            <Fragment key={`${wd}-${i}`}>
              <span
                ref={(el) => {
                  wordRefs.current[i] = el;
                }}
                className="inline-block"
                style={{ opacity: 0 }}
              >
                {wd}
              </span>
              {i < words.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </p>
      </div>

      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0"
      />

      {/* Top-right status timer / close control */}
      <div
        className="absolute flex items-center gap-2.5"
        style={{ right: 16, top: 14, height: 22 }}
      >
        <div
          className={`flex items-center gap-[5px] transition-opacity duration-300 motion-reduce:transition-none ${
            live ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            color: mutedColor,
            fontSize: 11,
            fontVariantNumeric: 'tabular-nums',
          }}
          aria-hidden={!live}
        >
          <span
            className={`block rounded-full ${
              status === 'thinking'
                ? 'gmv-pulse motion-reduce:animate-none'
                : ''
            }`}
            style={{ background: dotColor, width: 5, height: 5 }}
          />
          <span>{status}</span>
        </div>

        {embedded && onClose && (
          <button
            type="button"
            onClick={() => {
              stopSpeechCapture();
              onClose();
            }}
            title="Return to keyboard input"
            aria-label="Close voice input"
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors cursor-pointer ${
              isDarkTheme
                ? 'text-[#8E9DA6] hover:bg-white/10 hover:text-[#EEF3F5]'
                : 'text-[#647178] hover:bg-[#171B1E]/[0.07] hover:text-[#171B1E]'
            }`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Bottom-right action controls: Send (when done in embedded mode) + Circular Mic/Stop/Thinking key */}
      <div
        className="absolute flex items-center gap-2"
        style={{ right: 14, bottom: 18 }}
      >
        {embedded && phase === 'done' && onSendTranscript && (
          <button
            type="button"
            onClick={() => onSendTranscript(words.join(' '))}
            title="Send voice question"
            aria-label="Send voice question"
            className="inline-flex h-[41px] items-center gap-1.5 rounded-full bg-[#0F766E] hover:bg-[#0D655E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(15,118,110,0.48)] transition-all cursor-pointer active:scale-95"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Ask</span>
          </button>
        )}

        <button
          ref={buttonRef}
          type="button"
          onClick={onPress}
          aria-label={label}
          title={label}
          className={`relative grid place-items-center rounded-full outline-none transition-[background-color] duration-200 active:scale-95 motion-reduce:transition-none cursor-pointer ${
            isDarkTheme
              ? 'focus-visible:ring-2 focus-visible:ring-white/40'
              : 'focus-visible:ring-2 focus-visible:ring-[#0F766E]/40'
          }`}
          style={{
            width: 41,
            height: 41,
            background: actionBtnBg,
            boxShadow: actionBtnShadow,
            color: fgColor,
          }}
        >
          <span className={icon(!live)}>
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect x="9" y="2.5" width="6" height="12" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0" />
              <path d="M12 18v3.5" />
            </svg>
          </span>
          <span className={icon(phase === 'listening')}>
            <span
              className="block"
              style={{
                background: fgColor,
                width: 11,
                height: 11,
                borderRadius: 2.5,
              }}
            />
          </span>
          <span className={icon(phase === 'thinking')}>
            <span className="flex gap-[3px]">
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="block rounded-full"
                  style={{
                    background: fgColor,
                    width: 3.5,
                    height: 3.5,
                  }}
                />
              ))}
            </span>
          </span>
        </button>
      </div>

      <style>{`
        @keyframes gmv-pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.3 } }
        .gmv-pulse { animation: gmv-pulse 1.1s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .gmv-pulse { animation: none; } }
      `}</style>
    </div>
  );

  if (embedded) {
    return <div className={`w-full ${className}`}>{cardNode}</div>;
  }

  return (
    <div
      className={`relative flex w-full items-center justify-center px-4 ${className}`}
      style={{
        width: '100%',
        height,
        minHeight: 200,
        backgroundColor: isDarkTheme ? '#0B1318' : '#F4F7F6',
        ...tokenStyle,
      }}
    >
      {cardNode}
    </div>
  );
}

export default GlyphMoundVoiceInput;

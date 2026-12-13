// Fun sound effects for toddlers using Web Audio API (no audio files needed).
let ctx: AudioContext | null = null;
let muted = false;
/** osilator nada yang sedang/akan berbunyi (dihentikan saat mute) */
const activeTones = new Set<OscillatorNode>();

export function setMuted(m: boolean) {
  if (muted === m) return;
  muted = m;
  if (m) {
    stopMeows();
    stopSynthMeows();
    stopTones();
  }
}

function stopTones() {
  for (const osc of activeTones) {
    try {
      osc.stop();
    } catch {
      /* already stopped */
    }
  }
  activeTones.clear();
}

export function isMuted() {
  return muted;
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended" && !muted) void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface ToneOpts {
  freq: number;
  endFreq?: number;
  dur?: number;
  type?: OscillatorType;
  delay?: number;
  gain?: number;
}

function tone({
  freq,
  endFreq,
  dur = 0.14,
  type = "sine",
  delay = 0,
  gain = 0.22,
}: ToneOpts) {
  const a = ac();
  if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(a.destination);
  activeTones.add(osc);
  osc.onended = () => activeTones.delete(osc);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Short playful "pop" (color pick / region fill). pitch 0.6 - 1.6 */
export function popSound(pitch = 1) {
  tone({ freq: 520 * pitch, endFreq: 180 * pitch, dur: 0.13, type: "triangle" });
}

/** Noise 0,5 s sekali per aplikasi: tekstur napas pada meow. */
let noiseBuf: AudioBuffer | null = null;
function getNoiseBuf(a: AudioContext): AudioBuffer {
  if (!noiseBuf || noiseBuf.sampleRate !== a.sampleRate) {
    const len = Math.floor(a.sampleRate * 0.5);
    noiseBuf = a.createBuffer(1, len, a.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

/**
 * "Meow" pendek saat kucing dipilih. Yang membuatnya terdengar seperti
 * kucing adalah forman: sumber gigi gergaji (pita suara) dengan kontur
 * naik-turun plus vibrato, disaring dua bandpass vokal yang bergeser
 * "mi-a-u" (F1 450→850→500 Hz, F2 1900→2400→1400 Hz). Satu lowpass saja
 * hanya menyisakan desis gergaji — terdengar seperti beep sintetis.
 */
function meowGraph(a: AudioContext, dest: AudioNode, t0: number) {
  const dur = 0.5;
  const out = a.createGain();
  const src = a.createOscillator();

  // kontur "me-ow": naik saat mulut terbuka, lalu turun di akhir
  src.type = "sawtooth";
  src.frequency.setValueAtTime(400, t0);
  src.frequency.exponentialRampToValueAtTime(650, t0 + 0.1);
  src.frequency.exponentialRampToValueAtTime(560, t0 + 0.22);
  src.frequency.exponentialRampToValueAtTime(340, t0 + dur);

  // vibrato ~7 Hz supaya nadanya terasa hidup, bukan nada datar
  const lfo = a.createOscillator();
  const lfoAmt = a.createGain();
  lfo.frequency.value = 7;
  lfoAmt.gain.setValueAtTime(0, t0);
  lfoAmt.gain.linearRampToValueAtTime(16, t0 + 0.12);
  lfoAmt.gain.linearRampToValueAtTime(0, t0 + dur);
  lfo.connect(lfoAmt).connect(src.frequency);

  // dua forman paralel: di sinilah warna vokal "kucing" terbentuk
  const f1 = a.createBiquadFilter();
  f1.type = "bandpass";
  f1.Q.value = 7;
  f1.frequency.setValueAtTime(450, t0);
  f1.frequency.exponentialRampToValueAtTime(850, t0 + 0.1);
  f1.frequency.exponentialRampToValueAtTime(500, t0 + dur);

  const f2 = a.createBiquadFilter();
  f2.type = "bandpass";
  f2.Q.value = 9;
  f2.frequency.setValueAtTime(1900, t0);
  f2.frequency.exponentialRampToValueAtTime(2400, t0 + 0.1);
  f2.frequency.exponentialRampToValueAtTime(1400, t0 + dur);

  const g1 = a.createGain();
  const g2 = a.createGain();
  g1.gain.value = 1;
  g2.gain.value = 0.55;

  // sedikit sumber kering ber-lowpass: memberi badan tanpa mengaburkan forman
  const dry = a.createGain();
  const dryLp = a.createBiquadFilter();
  dryLp.type = "lowpass";
  dryLp.frequency.value = 4000;
  dry.gain.value = 0.12;

  src.connect(f1).connect(g1).connect(out);
  src.connect(f2).connect(g2).connect(out);
  src.connect(dryLp).connect(dry).connect(out);

  // desis napas halus saat mulut membuka
  const noise = a.createBufferSource();
  noise.buffer = getNoiseBuf(a);
  noise.loop = true;
  const hp = a.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1800;
  const ng = a.createGain();
  ng.gain.setValueAtTime(0.0001, t0);
  ng.gain.exponentialRampToValueAtTime(0.05, t0 + 0.04);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
  noise.connect(hp).connect(ng).connect(out);

  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(0.16, t0 + 0.03);
  out.gain.setValueAtTime(0.16, t0 + 0.3);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  out.connect(dest);

  for (const node of [src, lfo, noise]) {
    meowSources.add(node);
    node.onended = () => meowSources.delete(node);
    node.start(t0);
    node.stop(t0 + dur + 0.05);
  }
}

/* ------------------------------ suara kucing ------------------------------ */

/**
 * Meow asli rekaman kucing (CC0 — sumber di public/audio/kucing/CREDITS.md),
 * diputar lewat <audio> supaya terdengar persis seperti kucing sungguhan.
 * Bila berkas gagal dimuat, jatuh ke sintesis forman di bawah.
 */
const MEOW_CLIP = "/audio/kucing/meow-3.mp3";
let meowClip: HTMLAudioElement | null = null;
/** sumber meow sintetis yang sedang berbunyi (dihentikan saat mute) */
const meowSources = new Set<AudioScheduledSourceNode>();

function getMeow(): HTMLAudioElement {
  if (!meowClip) {
    meowClip = new Audio(MEOW_CLIP);
    meowClip.preload = "auto";
    meowClip.volume = 0.85;
  }
  return meowClip;
}

/** Muat meow di awal supaya ketukan pertama tidak menunggu unduhan. */
export function preloadMeow() {
  if (typeof window === "undefined") return;
  try {
    getMeow().load();
  } catch {
    /* audio tidak tersedia */
  }
}

function stopMeows() {
  try {
    meowClip?.pause();
  } catch {
    /* ignore */
  }
}

function stopSynthMeows() {
  for (const node of meowSources) {
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  }
  meowSources.clear();
}

/** Meow pendek saat kucing dipilih: rekaman asli dengan variasi nada kecil. */
export function meowSound() {
  if (muted) return;
  try {
    const clip = getMeow();
    clip.currentTime = 0;
    clip.playbackRate = 0.94 + Math.random() * 0.12;
    const p = clip.play();
    if (p) p.catch(synthMeow);
  } catch {
    synthMeow();
  }
}

/** Cadangan bila berkas meow tidak bisa diputar (mis. aset belum terunduh). */
function synthMeow() {
  if (muted) return;
  const a = ac();
  if (!a) return;
  meowGraph(a, a.destination, a.currentTime + 0.01);
}

/** Gentle click for tool buttons */
export function clickSound() {
  tone({ freq: 700, endFreq: 500, dur: 0.07, type: "square", gain: 0.12 });
}

/** Happy rising "boop" when opening a page */
export function openSound() {
  tone({ freq: 330, endFreq: 660, dur: 0.18, type: "sine" });
}

/** Celebration fanfare when saving */
export function tadaSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((f, i) =>
    tone({ freq: f, dur: 0.22, type: "triangle", delay: i * 0.09, gain: 0.25 })
  );
  tone({ freq: 1568, dur: 0.35, type: "sine", delay: 0.4, gain: 0.18 });
}

/** Sad-but-soft "whoosh" for undo / clear */
export function undoSound() {
  tone({ freq: 400, endFreq: 220, dur: 0.16, type: "sine", gain: 0.15 });
}

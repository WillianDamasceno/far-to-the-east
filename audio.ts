// Procedural Web Audio sound effects and ambience for Far to the East.
const muteKey = "far-to-the-east:muted";

let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let windGain: GainNode | null = null;
let clackDist = 0;
let musicTimer = 0;
let musicStep = 0;
let muted = (() => {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(muteKey) === "true";
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;

export function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem(muteKey, String(muted));
  } catch {}
  if (muted && windGain && ctx) {
    windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  }
  return muted;
}

function ensureCtx(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function playNoise(
  duration: number,
  {
    filter = "bandpass" as BiquadFilterType,
    freq = 1000,
    q = 1,
    gain = 0.25,
    delay = 0,
  } = {},
) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const flt = c.createBiquadFilter();
  flt.type = filter;
  flt.frequency.setValueAtTime(freq, t);
  flt.Q.setValueAtTime(q, t);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(flt);
  flt.connect(g);
  g.connect(c.destination);
  src.start(t);
  src.stop(t + duration + 0.02);
}

function playTone(
  type: OscillatorType,
  f1: number,
  f2: number,
  duration: number,
  { gain = 0.2, delay = 0 } = {},
) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, t);
  if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duration);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function playFormantVowel(
  c: AudioContext,
  dest: AudioNode,
  start: number,
  dur: number,
  f0Start: number,
  f0End: number,
  formants: [number, number, number][],
  gain = 0.32,
) {
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(f0Start, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, f0End), start + dur);

  // Sub-octave chest resonance for deep announcer tone
  const sub = c.createOscillator();
  sub.type = "triangle";
  sub.frequency.setValueAtTime(f0Start * 0.5, start);
  sub.frequency.exponentialRampToValueAtTime(Math.max(30, f0End * 0.5), start + dur);
  const subGain = c.createGain();
  subGain.gain.value = 0.25;
  sub.connect(subGain);

  const env = c.createGain();
  env.gain.setValueAtTime(0.001, start);
  env.gain.linearRampToValueAtTime(gain, start + 0.02);
  env.gain.setValueAtTime(gain * 0.9, start + dur * 0.78);
  env.gain.exponentialRampToValueAtTime(0.001, start + dur);

  formants.forEach(([freq, q, weight]) => {
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(freq, start);
    flt.Q.setValueAtTime(q, start);
    const fg = c.createGain();
    fg.gain.value = weight;
    osc.connect(flt);
    subGain.connect(flt);
    flt.connect(fg);
    fg.connect(env);
  });

  env.connect(dest);
  osc.start(start);
  sub.start(start);
  osc.stop(start + dur + 0.02);
  sub.stop(start + dur + 0.02);
}

function playFricative(
  c: AudioContext,
  dest: AudioNode,
  start: number,
  dur: number,
  freq: number,
  q: number,
  gain: number,
) {
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const flt = c.createBiquadFilter();
  flt.type = "bandpass";
  flt.frequency.setValueAtTime(freq, start);
  flt.Q.setValueAtTime(q, start);
  const g = c.createGain();
  g.gain.setValueAtTime(0.001, start);
  g.gain.linearRampToValueAtTime(gain, start + Math.min(0.02, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.001, start + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(dest);
  src.start(start);
  src.stop(start + dur + 0.02);
}

function playHeadshotVoice() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime + 0.04;

  // Voice bus with subtle announcer slapback echo
  const bus = c.createGain();
  bus.gain.value = 1.15;
  const delay = c.createDelay(0.5);
  delay.delayTime.value = 0.13;
  const echoGain = c.createGain();
  echoGain.gain.value = 0.24;
  bus.connect(c.destination);
  bus.connect(delay);
  delay.connect(echoGain);
  echoGain.connect(c.destination);

  // "HEAD": /h/ + /ɛ/ + /d/
  playFricative(c, bus, t + 0.0, 0.075, 1750, 1.1, 0.24);
  playFormantVowel(c, bus, t + 0.065, 0.17, 112, 94, [
    [550, 5.5, 1.0],
    [1800, 7.5, 0.65],
    [2500, 9.0, 0.32],
  ], 0.42);
  playFricative(c, bus, t + 0.255, 0.032, 2600, 2.0, 0.22);

  // "SHOT": /ʃ/ + /ɑ/ + /t/
  playFricative(c, bus, t + 0.33, 0.145, 2650, 2.2, 0.34);
  playFricative(c, bus, t + 0.33, 0.145, 4200, 2.0, 0.18);
  playFormantVowel(c, bus, t + 0.465, 0.22, 102, 76, [
    [730, 5.0, 1.0],
    [1090, 6.5, 0.75],
    [2440, 9.0, 0.28],
  ], 0.45);
  playFricative(c, bus, t + 0.72, 0.045, 3800, 1.8, 0.28);
}

export const sfx = {
  shot() {
    playNoise(0.14, { filter: "lowpass", freq: 1800, gain: 0.35 });
    playTone("sawtooth", 210, 55, 0.11, { gain: 0.25 });
  },
  hit() {
    playTone("sine", 140, 48, 0.09, { gain: 0.28, delay: 0.03 });
    playNoise(0.06, { filter: "lowpass", freq: 500, gain: 0.18, delay: 0.03 });
  },
  headshot() {
    // Visceral crunch + metallic ping
    playNoise(0.11, { filter: "bandpass", freq: 900, q: 1.2, gain: 0.32, delay: 0.02 });
    playTone("sine", 180, 42, 0.14, { gain: 0.34, delay: 0.02 });
    playTone("triangle", 1180, 760, 0.16, { gain: 0.14, delay: 0.03 });
    playHeadshotVoice();
  },
  miss() {
    playTone("sine", 1600, 620, 0.13, { gain: 0.08, delay: 0.04 });
  },
  knifeSwing() {
    playNoise(0.08, { filter: "bandpass", freq: 1450, q: 1.4, gain: 0.14 });
  },
  knifeHit() {
    playNoise(0.07, { filter: "highpass", freq: 2200, gain: 0.2 });
    playTone("sine", 150, 52, 0.09, { gain: 0.24 });
  },
  sneakKill() {
    playNoise(0.06, { filter: "bandpass", freq: 2600, q: 1.6, gain: 0.18 });
    playTone("sine", 110, 38, 0.15, { gain: 0.28, delay: 0.02 });
  },
  reloadStart() {
    playTone("triangle", 520, 320, 0.05, { gain: 0.12 });
    playTone("triangle", 400, 260, 0.04, { gain: 0.09, delay: 0.06 });
  },
  reloadDone() {
    playTone("triangle", 620, 920, 0.05, { gain: 0.14 });
    playTone("square", 1100, 880, 0.04, { gain: 0.07, delay: 0.06 });
  },
  guardShot() {
    playNoise(0.12, { filter: "bandpass", freq: 2200, q: 0.8, gain: 0.26 });
    playTone("square", 290, 95, 0.09, { gain: 0.16 });
  },
  shotgunShot() {
    playNoise(0.24, { filter: "lowpass", freq: 1400, gain: 0.42 });
    playTone("sawtooth", 145, 36, 0.2, { gain: 0.34 });
  },
  hurt() {
    playTone("sawtooth", 160, 65, 0.18, { gain: 0.28 });
    playNoise(0.12, { filter: "lowpass", freq: 600, gain: 0.2 });
  },
  money() {
    playTone("triangle", 880, 880, 0.08, { gain: 0.18 });
    playTone("triangle", 1318, 1318, 0.14, { gain: 0.18, delay: 0.07 });
  },
  heal() {
    playTone("sine", 523.25, 659.25, 0.12, { gain: 0.18 });
    playTone("sine", 659.25, 783.99, 0.16, { gain: 0.18, delay: 0.09 });
  },
  jump() {
    playTone("sine", 160, 310, 0.09, { gain: 0.1 });
  },
  land() {
    playTone("sine", 105, 45, 0.08, { gain: 0.16 });
    playNoise(0.05, { filter: "lowpass", freq: 400, gain: 0.1 });
  },
  win() {
    // Western major triad arpeggio
    [392, 493.88, 587.33, 783.99].forEach((f, i) =>
      playTone("triangle", f, f, 0.28, { gain: 0.18, delay: i * 0.09 }),
    );
  },
  lose() {
    // Low descending defeat chord
    [220, 196, 164.81, 130.81].forEach((f, i) =>
      playTone("sawtooth", f, f * 0.96, 0.26, { gain: 0.14, delay: i * 0.12 }),
    );
  },
};

// Spaghetti Western soundtrack in D minor (whistle, twangy guitar, upright bass, brushed percussion).
const STEP_SEC = 0.145; // ~103 BPM relaxed Western trot
const NOTE: Record<string, number> = {
  E1: 41.2,
  F1: 43.65,
  G1: 49.0,
  A1: 55.0,
  Bb1: 58.27,
  C2: 65.41,
  D2: 73.42,
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
};

function playGuitar(freq: number, duration = 0.45, gain = 0.06) {
  const c = ensureCtx();
  if (!c) return;
  const pluck = (delay: number, vol: number) => {
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t);
    const flt = c.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(2200, t);
    flt.frequency.exponentialRampToValueAtTime(340, t + duration);
    flt.Q.value = 2.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  };
  // Main pluck + subtle desert slapback echo
  pluck(0, gain);
  pluck(0.14, gain * 0.28);
}

function playWhistle(freq: number, duration = 0.42, gain = 0.048) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq * 0.985, t);
  osc.frequency.exponentialRampToValueAtTime(freq, t + 0.045);
  // Gentle vibrato
  const lfo = c.createOscillator();
  lfo.frequency.value = 5.4;
  const lfoGain = c.createGain();
  lfoGain.gain.value = freq * 0.009;
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  const g = c.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.05);
  g.gain.setValueAtTime(gain * 0.85, t + duration * 0.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);

  osc.connect(g);
  g.connect(c.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + duration + 0.03);
  lfo.stop(t + duration + 0.03);
  // Subtle breathy air on attack
  playNoise(duration * 0.6, { filter: "bandpass", freq: freq * 1.1, q: 6, gain: gain * 0.14 });
}

function playUprightBass(freq: number, duration = 0.36, gain = 0.09) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, t);
  const flt = c.createBiquadFilter();
  flt.type = "lowpass";
  flt.frequency.setValueAtTime(260, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(flt);
  flt.connect(g);
  g.connect(c.destination);
  osc.start(t);
  osc.stop(t + duration + 0.03);
}

// Lone Morricone-style whistle melody (64 steps = 4 bars).
const WHISTLE = [
  "A4", null, null, null, "D5", null, "A4", null, "F4", null, "G4", null, "A4", null, null, null,
  null, null, "F4", null, "G4", null, "A4", null, "Bb4", null, "A4", null, "G4", null, "E4", null,
  "A4", null, null, null, "D5", null, "C5", "Bb4", "A4", null, "G4", null, "F4", null, null, null,
  "E4", null, "F4", null, "G4", null, "E4", null, "D4", null, null, null, null, null, null, null,
];
// Twangy Western guitar arpeggio / chords.
const GUITAR = [
  "D3", null, "A3", null, "F3", null, "A3", null, "D3", null, "A3", null, "F3", null, "E3", null,
  "Bb3", null, "F3", null, "D3", null, "F3", null, "C4", null, "G3", null, "E3", null, "G3", null,
  "D3", null, "A3", null, "F3", null, "A3", null, "G3", null, "D3", null, "Bb3", null, "G3", null,
  "A3", null, "E3", null, "G3", null, "E3", null, "D3", null, "A3", null, "D3", null, null, null,
];
// Steady upright bass trot.
const BASS = [
  "D2", null, null, "D2", "A1", null, null, null, "D2", null, null, "D2", "A1", null, "F2", null,
  "Bb1", null, null, "Bb1", "F1", null, null, null, "C2", null, null, "C2", "G1", null, null, null,
  "D2", null, null, "D2", "A1", null, null, null, "G1", null, null, "G1", "D2", null, null, null,
  "A1", null, null, "A1", "E1", null, null, null, "D2", null, null, "A1", "D2", null, null, null,
];

function stepMusic() {
  const i = musicStep % WHISTLE.length;
  musicStep++;
  const w = WHISTLE[i];
  if (w) playWhistle(NOTE[w], STEP_SEC * 2.6);
  const g = GUITAR[i];
  if (g) playGuitar(NOTE[g], STEP_SEC * 2.8);
  const b = BASS[i];
  if (b) playUprightBass(NOTE[b], STEP_SEC * 2.2);
  if (i % 8 === 0) {
    // Soft low drum thump
    playTone("sine", 95, 42, 0.11, { gain: 0.055 });
  } else if (i % 8 === 4) {
    // Brushed snare / rim
    playNoise(0.08, { filter: "bandpass", freq: 1400, q: 1.2, gain: 0.028 });
  } else if (i % 4 === 3) {
    // Subtle gallop brush
    playNoise(0.04, { filter: "highpass", freq: 1900, gain: 0.015 });
  }
}

function clack(intensity: number) {
  const g = 0.09 * intensity;
  playNoise(0.045, { filter: "bandpass", freq: 380, q: 1.5, gain: g });
  playNoise(0.045, { filter: "bandpass", freq: 320, q: 1.5, gain: g * 0.85, delay: 0.095 });
}

export function updateAmbience(
  speed: number,
  wind: number,
  playing: boolean,
  dt: number,
) {
  if (muted || !playing) {
    if (windGain && ctx) windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    return;
  }
  const c = ensureCtx();
  if (!c) return;
  if (!windGain) {
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 520;
    flt.Q.value = 1.4;
    windGain = c.createGain();
    windGain.gain.value = 0;
    src.connect(flt);
    flt.connect(windGain);
    windGain.connect(c.destination);
    src.start();
  }
  windGain.gain.setTargetAtTime(Math.max(0, Math.min(1, wind)) * 0.055, c.currentTime, 0.08);

  musicTimer += dt;
  if (musicTimer >= STEP_SEC) {
    musicTimer %= STEP_SEC;
    stepMusic();
  }

  if (speed > 2) {
    clackDist += speed * dt;
    if (clackDist >= 135) {
      clackDist %= 135;
      clack(Math.min(1, speed / 150));
    }
  }
}

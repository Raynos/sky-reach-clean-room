/**
 * Pure offline DSP: renders sample data into Float32Arrays once, so that the
 * runtime only plays buffers. No WebAudio here; unit-tested.
 */

export type Rnd = () => number;

/** Small fast seeded PRNG (mulberry32). */
export function makeRng(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizePeak(buf: Float32Array, peak: number): Float32Array {
  let m = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > m) m = a;
  }
  if (m > 0) {
    const k = peak / m;
    for (let i = 0; i < buf.length; i++) buf[i] *= k;
  }
  return buf;
}

/** Seamlessly loopable noise of the given colour, peak-normalised. */
export function renderNoise(kind: 'white' | 'pink' | 'brown', n: number, rnd: Rnd): Float32Array {
  const fade = Math.min(4096, n >> 2);
  const gen = new Float32Array(n + fade);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < gen.length; i++) {
    const w = rnd() * 2 - 1;
    if (kind === 'white') gen[i] = w;
    else if (kind === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      gen[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    } else {
      last = (last + 0.02 * w) / 1.02;
      gen[i] = last * 3.5;
    }
  }
  // remove DC (matters for brown)
  let mean = 0;
  for (let i = 0; i < gen.length; i++) mean += gen[i];
  mean /= gen.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = gen[i] - mean;
  // crossfade the tail into the head so the loop point is continuous
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    out[i] = (gen[i] - mean) * k + (gen[n + i] - mean) * (1 - k);
  }
  return normalizePeak(out, 0.95);
}

/**
 * Stereo reverb impulse: early reflections + exponentially decaying noise
 * tail that darkens over time (warm "open air over clouds" space).
 */
export function renderImpulse(sr: number, seconds: number, rnd: Rnd): [Float32Array, Float32Array] {
  const len = Math.max(1, Math.floor(sr * seconds));
  const pre = Math.floor(sr * 0.012);
  const out: [Float32Array, Float32Array] = [new Float32Array(len), new Float32Array(len)];
  for (let ch = 0; ch < 2; ch++) {
    const b = out[ch];
    // early reflections
    for (let k = 0; k < 9; k++) {
      const at = pre + Math.floor(sr * (0.006 + rnd() * 0.07));
      if (at < len) b[at] += (rnd() < 0.5 ? -1 : 1) * (0.5 - k * 0.04);
    }
    // diffuse tail
    let y = 0;
    const decay = 6.9 / (seconds * 0.85);
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr;
      const pos = i / len;
      const env = Math.exp(-t * decay) * Math.min(1, t / 0.035);
      const alpha = 0.7 - 0.6 * pos; // darker as it decays
      y += alpha * (rnd() * 2 - 1 - y);
      b[i] += y * env * 0.9;
    }
    // soft fade on the very end
    const f = Math.min(len, Math.floor(sr * 0.05));
    for (let i = 0; i < f; i++) b[len - 1 - i] *= i / f;
  }
  return out;
}

/**
 * Karplus–Strong plucked string with fractional delay (accurate tuning).
 * bright 0..1 shapes the excitation; decay = seconds to -60 dB.
 */
export function renderPluck(freq: number, sr: number, seconds: number, bright: number, decay: number, rnd: Rnd): Float32Array {
  const n = Math.max(1, Math.floor(sr * seconds));
  const out = new Float32Array(n);
  const period = sr / freq;
  const L = Math.max(1.5, period - 0.5);
  const start = Math.min(n, Math.ceil(L) + 2);
  // excitation: filtered noise burst, one period long
  let lp = 0;
  const a = 0.15 + 0.8 * bright;
  for (let i = 0; i < start; i++) {
    lp += a * (rnd() * 2 - 1 - lp);
    out[i] = lp;
  }
  let mean = 0;
  for (let i = 0; i < start; i++) mean += out[i];
  mean /= start;
  for (let i = 0; i < start; i++) out[i] -= mean;
  const rho = Math.pow(10, (-3 * period) / (decay * sr));
  const lag = Math.ceil(L);
  const fr = lag - L;
  const left = 1 - fr;
  for (let i = start; i < n; i++) {
    const i0 = i - lag;
    const s1 = out[i0] * left + out[i0 + 1] * fr;
    const s0 = out[i0 - 1] * left + out[i0] * fr;
    out[i] = rho * 0.5 * (s0 + s1);
  }
  // soften the onset a hair and fade the end
  const atk = Math.min(n, Math.floor(sr * 0.002));
  for (let i = 0; i < atk; i++) out[i] *= i / atk;
  const f = Math.min(n, Math.floor(sr * 0.08));
  for (let i = 0; i < f; i++) out[n - 1 - i] *= i / f;
  return normalizePeak(out, 0.9);
}

/** Kalimba / glass tine: sine fundamental + quickly dying inharmonic modes. */
export function renderTine(freq: number, sr: number, seconds: number): Float32Array {
  const n = Math.max(1, Math.floor(sr * seconds));
  const out = new Float32Array(n);
  const modes = [
    [1, 1, seconds * 0.45],
    [2.01, 0.1, 0.35],
    [5.93, 0.28, 0.07],
    [8.7, 0.08, 0.03],
  ];
  const tw = (2 * Math.PI) / sr;
  for (const [ratio, amp, tau] of modes) {
    const f = freq * ratio;
    if (f > sr * 0.45) continue;
    const w = tw * f;
    const k = Math.exp(-1 / (tau * sr));
    // Consecutive samples of a sine at this fixed frequency.
    const step = 2 * Math.cos(w);
    let current = 0;
    let previous = -Math.sin(w);
    let e = amp;
    for (let i = 0; i < n; i++) {
      out[i] += current * e;
      const next = step * current - previous;
      previous = current;
      current = next;
      e *= k;
    }
  }
  const atk = Math.min(n, Math.floor(sr * 0.003));
  for (let i = 0; i < atk; i++) out[i] *= i / atk;
  const f = Math.min(n, Math.floor(sr * 0.05));
  for (let i = 0; i < f; i++) out[n - 1 - i] *= i / f;
  return normalizePeak(out, 0.9);
}

/** Sparse random clicks with tiny rings: fire crackle, sparks, debris. */
export function renderCrackle(sr: number, seconds: number, rnd: Rnd): Float32Array {
  const n = Math.max(1, Math.floor(sr * seconds));
  const out = new Float32Array(n);
  const p = 900 / sr; // ~900 events per second at full density
  for (let i = 0; i < n; i++) {
    if (rnd() < p) {
      const amp = (rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), 2);
      const ring = 8 + Math.floor(rnd() * 40);
      for (let j = 0; j < ring && i + j < n; j++) out[i + j] += amp * (1 - j / ring) * (j % 2 ? -1 : 1);
    }
  }
  return normalizePeak(out, 0.95);
}

/** Symmetric soft-clip curve for a WaveShaperNode. */
export function makeDriveCurve(amount: number, size = 1024): Float32Array {
  const c = new Float32Array(size);
  const k = Math.max(0.01, amount);
  const norm = Math.tanh(k);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    c[i] = Math.tanh(k * x) / norm;
  }
  return c;
}

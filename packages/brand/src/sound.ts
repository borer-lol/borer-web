// Synthesizes the sound for a video from its cues: a quiet pad under the whole
// clip and small, soft sounds on the cues. Seeded, so a render is the same
// every time. Nothing is sampled, so there is nothing to license.
import type { Cue } from './kit.ts';

const SR = 48000;
type Rand = () => number;

function rng(seed: number): Rand {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const get = (a: Float32Array, i: number): number => a[i] ?? 0;

/** One-pole low-pass, in place. */
function lowpass(buf: Float32Array, hz: number): void {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / SR);
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    y += a * (get(buf, i) - y);
    buf[i] = y;
  }
}

/** A stereo bus. */
interface Bus {
  readonly l: Float32Array;
  readonly r: Float32Array;
}

/** Adds `src` into the bus at time t with a gain and an equal-power pan (-1..1). */
function mix(bus: Bus, src: Float32Array, t: number, gain: number, pan = 0): void {
  const o = Math.round(t * SR);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < src.length && o + i < bus.l.length; i++) {
    if (o + i < 0) continue;
    bus.l[o + i] = get(bus.l, o + i) + get(src, i) * gl;
    bus.r[o + i] = get(bus.r, o + i) + get(src, i) * gr;
  }
}

const env = (i: number, n: number, att: number, rel: number): number =>
  Math.min(1, i / (att * SR)) * Math.exp(-i / SR / rel) * (i < n ? 1 : 0);

/** Fills a buffer of `secs` seconds from a per-sample function. */
const voice = (secs: number, f: (i: number, n: number) => number): Float32Array => {
  const n = Math.round(secs * SR);
  return Float32Array.from({ length: n }, (_, i) => f(i, n));
};

/** A sine whose frequency follows `hz(i, n)`, as a per-sample phase. */
const phase = (hz: (i: number, n: number) => number): ((i: number, n: number) => number) => {
  let ph = 0;
  return (i, n) => {
    ph += (2 * Math.PI * hz(i, n)) / SR;
    return ph;
  };
};

const voices = {
  /** A soft key: a short band of noise, a few milliseconds long. */
  click(r: Rand, pitch: number): Float32Array {
    const b = voice(0.03, (i, n) => (r() * 2 - 1) * env(i, n, 0.0005, 0.006));
    lowpass(b, 2600 * pitch);
    return b;
  },
  /** A rounded blip: a sine with a quick upward glide. */
  land(): Float32Array {
    const ph = phase((i) => 660 + 220 * Math.min(1, i / (0.03 * SR)));
    return voice(0.5, (i, n) => {
      const p = ph(i, n);
      return (Math.sin(p) * 0.7 + Math.sin(p * 2) * 0.12) * env(i, n, 0.002, 0.09);
    });
  },
  tick(r: Rand): Float32Array {
    return voice(
      0.12,
      (i, n) =>
        Math.sin((2 * Math.PI * 1760 * (i + 1)) / SR) * env(i, n, 0.001, 0.025) +
        (r() * 2 - 1) * 0.15 * env(i, n, 0.0005, 0.004),
    );
  },
  /** A breath of filtered noise that rises and falls over `len` seconds. */
  swell(r: Rand, len: number, hz: number): Float32Array {
    const b = voice(len, (i, n) => (r() * 2 - 1) * Math.sin((Math.PI * i) / n) ** 2);
    lowpass(b, hz);
    lowpass(b, hz);
    return b;
  },
  /** The bore: a low hum whose pitch and brightness climb as it drills in. */
  drill(r: Rand, len: number): Float32Array {
    const ph = phase((i, n) => 55 + 55 * (i / n) ** 2);
    const b = voice(len, (i, n) => {
      const p = i / n;
      const a = ph(i, n);
      const fade = Math.min(1, p * 4) * Math.min(1, (1 - p) * 6);
      return (Math.sin(a) * 0.6 + Math.sin(a * 3.01) * 0.12 * p + (r() * 2 - 1) * 0.05 * p) * fade;
    });
    lowpass(b, 1400);
    return b;
  },
  /** The landing under the logo: a sub thump and a soft fifth above it. */
  hit(): Float32Array {
    const p1 = phase((i) => 48 + 40 * Math.exp(-i / (0.05 * SR)));
    return voice(3.2, (i, n) => {
      const t = (2 * Math.PI * (i + 1)) / SR;
      return (
        Math.sin(p1(i, n)) * env(i, n, 0.002, 0.5) +
        (Math.sin(t * 440) * 0.09 + Math.sin(t * 659.25) * 0.06) * env(i, n, 0.08, 1.1)
      );
    });
  },
  chime(): Float32Array {
    const fs = [880, 1318.5, 1760];
    return voice(
      2.4,
      (i, n) =>
        fs.reduce((v, f, k) => v + Math.sin((2 * Math.PI * f * i) / SR) * (0.5 / (k + 1)), 0) *
        env(i, n, 0.004, 0.45),
    );
  },
};

/** A slow pad on A: stacked sines with gentle beating, low-passed, fading in and out. */
function pad(bus: Bus, dur: number): void {
  const n = bus.l.length;
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  [110, 164.81, 220, 246.94, 329.63].forEach((f, k) => {
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const lfo = 0.6 + 0.4 * Math.sin(2 * Math.PI * (0.07 + k * 0.023) * t + k);
      l[i] = get(l, i) + (Math.sin(2 * Math.PI * f * t) * lfo) / (k + 1.5);
      r[i] = get(r, i) + (Math.sin(2 * Math.PI * f * 1.003 * t + k) * lfo) / (k + 1.5);
    }
  });
  lowpass(l, 900);
  lowpass(r, 900);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const g = 0.05 * Math.min(1, t / 1.2) * Math.min(1, (dur - t) / 1.0);
    bus.l[i] = get(bus.l, i) + get(l, i) * g;
    bus.r[i] = get(bus.r, i) + get(r, i) * g;
  }
}

/** A small Schroeder reverb: parallel combs into series all-passes. */
function reverb(x: Float32Array, seed: number): Float32Array {
  const out = new Float32Array(x.length);
  for (const [d, g] of [
    [1557, 0.8],
    [1617, 0.79],
    [1491, 0.8],
    [1422, 0.78],
  ] as const) {
    const buf = new Float32Array(d + seed);
    let k = 0;
    let lp = 0;
    for (let i = 0; i < x.length; i++) {
      const y = get(buf, k);
      lp = y * 0.6 + lp * 0.4;
      buf[k] = get(x, i) + lp * g;
      k = (k + 1) % buf.length;
      out[i] = get(out, i) + y * 0.25;
    }
  }
  for (const d of [225, 556, 441]) {
    const buf = new Float32Array(d);
    let k = 0;
    for (let i = 0; i < out.length; i++) {
      const b = get(buf, k);
      const v = get(out, i);
      buf[k] = v + b * 0.5;
      out[i] = -v * 0.5 + b;
      k = (k + 1) % d;
    }
  }
  return out;
}

/** Returns the soundtrack for a clip as a 48 kHz 16-bit stereo WAV. */
export function soundtrack(duration: number, cues: readonly Cue[]): Buffer {
  const n = Math.round(duration * SR);
  const dry: Bus = { l: new Float32Array(n), r: new Float32Array(n) };
  const fx: Bus = { l: new Float32Array(n), r: new Float32Array(n) };
  const r = rng(42);
  pad(dry, duration);
  for (const c of cues) {
    switch (c.kind) {
      case 'type':
        for (let t = 0; t < c.len; t += 0.045 + r() * 0.035)
          mix(fx, voices.click(r, 0.8 + r() * 0.5), c.t + t, 0.16, (r() - 0.5) * 0.3);
        break;
      case 'land':
        mix(fx, voices.land(), c.t, 0.13);
        break;
      case 'tick':
        mix(fx, voices.tick(r), c.t, 0.06, c.pan);
        break;
      case 'cell':
        mix(fx, voices.click(r, 1.6 + c.pitch), c.t, 0.12, c.pan);
        break;
      case 'wipe':
        mix(fx, voices.swell(r, 0.75, 1100), c.t, 0.5);
        break;
      case 'swell':
        mix(fx, voices.swell(r, 1.4, 700), c.t, 0.55);
        break;
      case 'drill':
        mix(fx, voices.drill(r, c.len), c.t, 0.22);
        break;
      case 'hit':
        mix(fx, voices.hit(), c.t, 0.5);
        break;
      case 'chime':
        mix(fx, voices.chime(), c.t, 0.05, 0.15);
        break;
    }
  }
  const wl = reverb(fx.l, 0);
  const wr = reverb(fx.r, 23);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    dry.l[i] = get(dry.l, i) + get(fx.l, i) + get(wl, i) * 0.35;
    dry.r[i] = get(dry.r, i) + get(fx.r, i) + get(wr, i) * 0.35;
    peak = Math.max(peak, Math.abs(get(dry.l, i)), Math.abs(get(dry.r, i)));
  }
  const g = 0.85 / peak;
  const pcm = Buffer.alloc(44 + n * 4);
  pcm.write('RIFF', 0);
  pcm.writeUInt32LE(36 + n * 4, 4);
  pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(2, 22);
  pcm.writeUInt32LE(SR, 24);
  pcm.writeUInt32LE(SR * 4, 28);
  pcm.writeUInt16LE(4, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(n * 4, 40);
  const fade = (i: number): number => Math.min(1, i / (0.02 * SR), (n - i) / (0.3 * SR));
  const s16 = (v: number): number => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
  for (let i = 0; i < n; i++) {
    pcm.writeInt16LE(s16(get(dry.l, i) * g * fade(i)), 44 + i * 4);
    pcm.writeInt16LE(s16(get(dry.r, i) * g * fade(i)), 46 + i * 4);
  }
  return pcm;
}

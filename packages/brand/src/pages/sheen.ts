// The sheen: brushed metal in long diagonal streaks with fine grain, the
// ground the site's terminal windows float on. Seeded, so it never changes.
import { byId } from '../kit.ts';
import { palette } from '../tokens.ts';

const canvas = byId('c', HTMLCanvasElement);
const ctx = canvas.getContext('2d');
if (ctx === null) throw new Error('no 2d context');
const W = canvas.width;
const H = canvas.height;

let seed = 0x2f6b9d1;
const rand = (): number => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

ctx.fillStyle = palette.dark.bg;
ctx.fillRect(0, 0, W, H);

// Wide soft bands of light from lower left to upper right, brightest through
// the middle, with a few fine bright lines riding on them. Smooth, not scratchy.
const angle = -0.55;
ctx.save();
ctx.translate(W / 2, H / 2);
ctx.rotate(angle);
const streak = (y: number, w: number, a: number, shade: number, blur: number) => {
  const len = W * (1.1 + rand() * 1.2);
  const x = (rand() - 0.5) * W * 0.9 - len / 2;
  const rgb = `${String(shade)},${String(shade)},${String(shade + 3)}`;
  const g = ctx.createLinearGradient(x, 0, x + len, 0);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.5, `rgba(${rgb},${a.toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.filter = `blur(${String(blur)}px)`;
  ctx.fillStyle = g;
  ctx.fillRect(x, y - w / 2, len, w);
};
for (let i = 0; i < 46; i++) {
  const y = (rand() - 0.5) * H * 1.8;
  const band = Math.exp(-((y / (H * 0.42)) ** 2));
  streak(y, 60 + rand() * 220, (0.05 + rand() * 0.16) * band, 170 + Math.floor(rand() * 60), 46);
}
for (let i = 0; i < 18; i++) {
  const y = (rand() - 0.5) * H * 1.1;
  const band = Math.exp(-((y / (H * 0.36)) ** 2));
  streak(y, 2 + rand() * 4, (0.12 + rand() * 0.22) * band, 225, 2.5);
}
ctx.restore();
ctx.filter = 'none';

// Vignette toward the corners.
const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.75);
v.addColorStop(0, 'rgba(11,12,14,0)');
v.addColorStop(1, 'rgba(11,12,14,0.85)');
ctx.fillStyle = v;
ctx.fillRect(0, 0, W, H);

// Grain: faint single-pixel noise, just enough to keep the bands from banding.
const img = ctx.getImageData(0, 0, W, H);
const d = img.data;
for (let i = 0; i < d.length; i += 4) {
  const n = (rand() - 0.5) * 9;
  d[i] = Math.max(0, Math.min(255, (d[i] ?? 0) + n));
  d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] ?? 0) + n));
  d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] ?? 0) + n));
}
ctx.putImageData(img, 0, 0);
document.body.dataset['done'] = '';

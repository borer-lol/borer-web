// Writes assets/grain.png: a 256 x 256 tile of sparse light specks on black,
// laid over backgrounds with `screen`. Seeded, so it never changes.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const N = 256;
let s = 0x9e3779b9;
const rand = (): number => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 2 ** 32;
};
const px = Buffer.alloc(N * N);
for (let i = 0; i < px.length; i++) if (rand() < 0.2) px[i] = 18 + Math.round(rand() ** 1.6 * 90);

const out = fileURLToPath(new URL('../assets/grain.png', import.meta.url));
const r = spawnSync(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'gray',
    '-s',
    `${N}x${N}`,
    '-i',
    '-',
    '-frames:v',
    '1',
    out,
  ],
  { input: px },
);
if (r.status !== 0) throw new Error(`ffmpeg exited ${String(r.status)}`);
console.log('wrote assets/grain.png');

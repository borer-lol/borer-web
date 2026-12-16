// Renders every file under assets/: the logo set, the banners and the videos.
//
//   bun run render                 everything
//   bun run render logo banner     only those groups (logo, banner, sheen, sheet)
//   bun run render video:intro     one video
//
// Pages are served by Vite from src/pages, so they import the same TypeScript
// the site does. Needs Chrome (CHROME, or the default install) and ffmpeg.
import { spawn } from 'node:child_process';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import { createServer } from 'vite';
import word from '../generated/wordmark.json' with { type: 'json' };
import { CARDS, LAYOUTS } from './cards.ts';
import type { Scene } from './kit.ts';
import { artSvg, type Ink, iconSvg, type Shape, tileSvg } from './logo.ts';
import { soundtrack } from './sound.ts';
import type { Theme } from './tokens.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const assets = join(root, 'assets');
const CHROME: Partial<Record<NodeJS.Platform, string>> = {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
};
const chrome = process.env['CHROME'] ?? CHROME[process.platform] ?? '/usr/bin/google-chrome';
const ARGS = ['--hide-scrollbars', '--force-color-profile=srgb'];

async function put(rel: string, data: string | Buffer): Promise<void> {
  const path = join(assets, rel);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
  console.log(`wrote assets/${rel}`);
}

/** Runs ffmpeg with `args`, feeding `input` on stdin, and returns its stdout. */
function ffmpeg(args: readonly string[], input?: Buffer): Promise<Buffer> {
  return new Promise((ok, fail) => {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args]);
    const parts: Buffer[] = [];
    ff.stdout.on('data', (d: Buffer) => parts.push(d));
    ff.stderr.pipe(process.stderr);
    ff.on('close', (c) =>
      c === 0 ? ok(Buffer.concat(parts)) : fail(new Error(`ffmpeg exited ${String(c)}`)),
    );
    ff.stdin.end(input);
  });
}

/** Box-filters a supersampled PNG down to its size: the cleanest antialiasing there is. */
const downscale = (png: Buffer, w: number, h: number): Promise<Buffer> =>
  ffmpeg(
    [
      '-f',
      'png_pipe',
      '-i',
      '-',
      '-vf',
      `scale=${w}:${h}:flags=area`,
      '-pix_fmt',
      'rgba',
      '-f',
      'image2pipe',
      '-c:v',
      'png',
      '-',
    ],
    png,
  );

/** Rasterizes an SVG string to a `w` by `h` PNG, supersampled four times, transparent where it is. */
async function png(page: Page, rel: string, src: string, w: number, h: number): Promise<void> {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 4 });
  const sized = src.replace(/width="[\d.]+" height="[\d.]+"/, `width="${w}" height="${h}"`);
  await page.setContent(`<html><body style="margin:0;background:transparent">${sized}</body></html>`);
  const big = await page.screenshot({
    type: 'png',
    omitBackground: true,
    clip: { x: 0, y: 0, width: w, height: h },
  });
  await put(rel, await downscale(Buffer.from(big), w, h));
}

/** Height in pixels of each shape's 1x PNG; a file on a plate is twice as tall, so the art keeps its size. */
const LOGO_PX: Readonly<Record<Shape, number>> = { mark: 512, logo: 240, stacked: 400 };
const INKS = ['auto', 'dark', 'light', 'black', 'white'] as const;
const PLATES = ['dark', 'light'] as const;

/** Writes one logo file as SVG and, unless it follows the viewer's theme, as PNG at 1x and 2x. */
async function art(page: Page, kind: Shape, ink: Ink, plate?: Theme): Promise<void> {
  const name = plate === undefined ? (ink === 'auto' ? kind : `${kind}-${ink}`) : `${kind}-on-${plate}`;
  const src = artSvg(kind, word, ink, plate);
  await put(`logo/${name}.svg`, src);
  if (ink === 'auto' && plate === undefined) return;
  const [, vw = 1, vh = 1] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(src)?.map(Number) ?? [];
  const h = LOGO_PX[kind] * (plate === undefined ? 1 : 2);
  for (const k of [1, 2]) {
    const file = `logo/${name}${k === 1 ? '' : '@2x'}.png`;
    await png(page, file, src, Math.round((h * k * vw) / vh), h * k);
  }
}

/** The flat tile at the sizes browsers and app bundles ask for: pad and corner as shares of the size. */
const FAVICONS = [
  { n: 16, pad: 0.1, round: 0.2 },
  { n: 32, pad: 0.14, round: 0.2 },
  { n: 180, pad: 0.2, round: 0 },
  { n: 512, pad: 0.2, round: 0.225 },
] as const;

async function logo(page: Page): Promise<void> {
  for (const kind of ['mark', 'logo', 'stacked'] as const) {
    for (const ink of INKS) await art(page, kind, ink);
    for (const plate of PLATES) await art(page, kind, plate, plate);
  }
  const grain = (await readFile(join(assets, 'grain.png'))).toString('base64');
  const icon = iconSvg(grain, 1024, true, 0.21);
  // A larger mark than the icon's: avatars are shown small and cropped to a circle, which it clears.
  const avatar = iconSvg(grain, 1024, false, 0.16);
  await put('logo/icon.svg', icon);
  await put('logo/avatar.svg', avatar);
  for (const n of [1024, 512, 256, 64, 32]) await png(page, `logo/icon-${n}.png`, icon, n, n);
  for (const n of [1024, 512]) await png(page, `logo/avatar-${n}.png`, avatar, n, n);
  for (const f of FAVICONS)
    await png(page, `favicon/favicon-${f.n}.png`, tileSvg('dark', f.n, f.pad, f.round), f.n, f.n);
}

/** The sheen texture the site's terminal windows sit on. */
async function sheen(page: Page, base: string): Promise<void> {
  await load(page, `${base}/sheen.html`, 1600, 1000, 1);
  await page.waitForSelector('body[data-done]');
  const png = Buffer.from(
    await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1600, height: 1000 } }),
  );
  await ffmpeg(
    [
      '-f',
      'png_pipe',
      '-i',
      '-',
      '-c:v',
      'libaom-av1',
      '-still-picture',
      '1',
      '-crf',
      '30',
      join(assets, 'sheen.avif'),
    ],
    png,
  );
  console.log('wrote assets/sheen.avif');
}

async function load(page: Page, url: string, w: number, h: number, scale: number): Promise<void> {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: scale });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
}

/** Returns what overflows a card's copy box: a line wider than its room, or copy outside its insets. */
const overflow = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const copy = document.getElementById('copy');
    if (copy === null) return ['no #copy'];
    const box = copy.getBoundingClientRect();
    const wide = [...copy.querySelectorAll<HTMLElement>('.ln')]
      .filter((l) => l.scrollWidth > l.clientWidth + 0.5 || l.getBoundingClientRect().right > box.right + 0.5)
      .map((l) => `too wide: ${l.textContent}`);
    const kids = [...copy.children].map((k) => k.getBoundingClientRect());
    const column = getComputedStyle(copy).flexDirection === 'column';
    const tall = kids.some(
      (k, i) =>
        k.top < box.top - 0.5 ||
        k.bottom > box.bottom + 0.5 ||
        (column && (kids[i + 1]?.top ?? Infinity) < k.bottom - 0.5),
    );
    return tall ? [...wide, 'copy outside its box'] : wide;
  });

/**
 * Returns a still's PNG reduced to a 64-color palette: its grain is noise no lossless coder
 * shrinks, and the palette keeps it within about 50 dB of the original at a third of the size.
 */
const squeeze = (png: Buffer): Promise<Buffer> =>
  ffmpeg(
    [
      ...['-f', 'png_pipe', '-i', '-', '-vf'],
      'split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none',
      ...['-compression_level', '100', '-pred', 'mixed', '-f', 'image2pipe', '-c:v', 'png', '-'],
    ],
    png,
  );

/** Loads a card page, refuses it if its copy overflows, and writes it squeezed; returns the full PNG. */
async function shoot(
  page: Page,
  url: string,
  out: string,
  w: number,
  h: number,
  scale: number,
): Promise<Buffer> {
  await load(page, url, w, h, scale);
  const bad = await overflow(page);
  if (bad.length > 0) throw new Error(`${out}: ${bad.join('; ')}`);
  const png = Buffer.from(await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: w, height: h } }));
  await put(out, await squeeze(png));
  return png;
}

/** One rendered still, as banner/index.json lists it for the brand sheet. */
interface Still {
  readonly layout: string;
  readonly size: string;
  readonly theme: Theme;
  readonly file: string;
}

async function stills(page: Page, base: string): Promise<void> {
  const index: Still[] = [];
  for (const c of CARDS) {
    for (const theme of c.themes) {
      const out = `banner/${c.out.replace('{theme}', theme)}.png`;
      const png = await shoot(page, `${base}/card.html?card=${c.out}&theme=${theme}`, out, c.w, c.h, c.scale);
      index.push({ layout: 'split', size: `${c.w * c.scale}x${c.h * c.scale}`, theme, file: out });
      if (c.jpg) {
        const jpg = out.replace(/\.png$/, '.jpg');
        await ffmpeg(['-f', 'png_pipe', '-i', '-', '-q:v', '3', join(assets, jpg)], png);
        console.log(`wrote assets/${jpg}`);
      }
    }
  }
  for (const [layout, sizes] of LAYOUTS)
    for (const s of sizes)
      for (const theme of ['dark', 'light'] as const) {
        const out = `banner/${layout}/${s.name}-${theme}.png`;
        const url = `${base}/card.html?layout=${layout}&w=${s.w}&h=${s.h}&theme=${theme}`;
        await shoot(page, url, out, s.w, s.h, s.scale);
        index.push({ layout, size: s.name, theme, file: out });
      }
  await put(
    'banner/index.json',
    `${JSON.stringify(index, null, 2)}
`,
  );
}

/** The one-page brand sheet, as tall as its content. */
async function sheet(page: Page, base: string): Promise<void> {
  await load(page, `${base}/sheet.html`, 1600, 1000, 1);
  const h = await page.evaluate(() => Math.ceil(document.body.scrollHeight));
  await page.setViewport({ width: 1600, height: h, deviceScaleFactor: 1 });
  await put('brand-sheet.png', Buffer.from(await page.screenshot({ type: 'png', fullPage: true })));
}

const VIDEOS = ['intro', 'layers', 'session', 'direct'] as const;
const FPS = 60;

/** Steps a page's scene frame by frame into ffmpeg, then lays its soundtrack under it. */
async function video(browser: Browser, base: string, name: (typeof VIDEOS)[number]): Promise<void> {
  const page = await browser.newPage();
  await load(page, `${base}/video/${name}.html`, 1920, 1080, 1);
  const scene = await page.evaluate(() => {
    const s: Scene | undefined = window.scene;
    return s === undefined ? undefined : { duration: s.duration, poster: s.poster, cues: s.cues };
  });
  if (scene === undefined) throw new Error(`video/${name}.html did not call play()`);
  const mp4 = join(assets, 'video', `borer-${name}.mp4`);
  const silent = `${mp4}.silent.mp4`;
  const wav = `${mp4}.wav`;
  await mkdir(dirname(mp4), { recursive: true });
  const enc = spawn('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'],
    ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', silent],
  ]);
  enc.stderr.pipe(process.stderr);
  const done = new Promise<void>((ok, fail) =>
    enc.on('close', (c) => (c === 0 ? ok() : fail(new Error(`encode ${String(c)}`)))),
  );
  const n = Math.round(scene.duration * FPS);
  for (let i = 0; i < n; i++) {
    await page.evaluate((t) => window.scene?.frame(t), i / FPS);
    const frame = await page.screenshot({
      type: 'png',
      optimizeForSpeed: true,
      clip: { x: 0, y: 0, width: 1920, height: 1080 },
    });
    if (!enc.stdin.write(frame)) await new Promise((ok) => enc.stdin.once('drain', ok));
  }
  enc.stdin.end();
  await done;
  await writeFile(wav, soundtrack(scene.duration, scene.cues));
  await ffmpeg([
    '-i',
    silent,
    '-i',
    wav,
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-shortest',
    '-movflags',
    '+faststart',
    mp4,
  ]);
  await rm(silent);
  await rm(wav);
  console.log(
    `wrote assets/video/borer-${name}.mp4 (${String(n)} frames, ${String(scene.cues.length)} cues)`,
  );
  const poster = join(assets, 'video', `borer-${name}.avif`);
  await ffmpeg([
    '-i',
    mp4,
    '-ss',
    String(scene.poster),
    '-frames:v',
    '1',
    '-c:v',
    'libaom-av1',
    '-still-picture',
    '1',
    '-crf',
    '30',
    poster,
  ]);
  console.log(`wrote assets/video/borer-${name}.avif`);
  const gifTmp = `${mp4}.gif`;
  await ffmpeg([
    '-i',
    mp4,
    '-vf',
    'fps=24,scale=880:-1:flags=lanczos,hqdn3d=6:6:8:8,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop',
    '0',
    gifTmp,
  ]);
  await rename(gifTmp, join(assets, 'video', `borer-${name}.gif`));
  await page.close();
}

const want = process.argv.slice(2);
const on = (k: string): boolean =>
  want.length === 0 || want.includes(k) || want.includes(k.split(':')[0] ?? k);

const server = await createServer({
  root: join(root, 'src', 'pages'),
  logLevel: 'error',
  server: { port: 0, hmr: false, watch: null },
});
await server.listen();
const base = server.resolvedUrls?.local[0]?.replace(/\/$/, '');
if (base === undefined) throw new Error('vite did not report a URL');
try {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ARGS });
  try {
    const page = await browser.newPage();
    if (on('logo')) await logo(page);
    if (on('banner')) await stills(page, base);
    if (on('sheen')) await sheen(page, base);
    if (on('sheet')) await sheet(page, base);
  } finally {
    await browser.close();
  }
  // One browser per job: a background tab in headless Chrome stops painting.
  await Promise.all(
    VIDEOS.filter((v) => on(`video:${v}`)).map(async (v) => {
      const b = await puppeteer.launch({ executablePath: chrome, headless: true, args: ARGS });
      try {
        await video(b, base, v);
      } finally {
        await b.close();
      }
    }),
  );
} finally {
  await server.close();
}

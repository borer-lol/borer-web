// The gate: `bun run check`. Done means every step here passes.
//
//  1. generated files are what their generators make (brand and the plugin
//     guide always; data when the borer binary is there to sync from)
//  2. biome, oxlint with types, tsc for every package, the unit tests, knip
//  3. a prerendered production build, whose route tree is the committed one
//  4. every internal link in the built HTML lands on a page
//  5. the home page, served the way Railway serves it, stays inside budget
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const web = join(root, 'apps', 'web');
const isWin = process.platform === 'win32';
const chrome =
  process.env['CHROME'] ??
  (isWin ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome');

declare global {
  interface Window {
    /** Largest contentful paint so far, in ms; set by the budget step. */
    lcp?: number;
    /** Cumulative layout shift so far; set by the budget step. */
    cls?: number;
  }
}

/** Budgets for the home page on a cold load. */
const BUDGET = { lcpMs: 1000, cls: 0.01, jsKb: 140 } as const;
/** Cold loads measured; the budget is checked against each metric's median. */
const RUNS = 3;

let failed = 0;
function step(name: string, cmd: string, args: readonly string[], cwd = root): void {
  process.stdout.write(`\n— ${name}\n`);
  const r = isWin
    ? spawnSync([cmd, ...args].join(' '), { cwd, stdio: 'inherit', shell: true })
    : spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0) {
    failed++;
    console.error(`✗ ${name} (exit ${String(r.status)})`);
  }
}

function snapshot(dir: string): Map<string, string> {
  const m = new Map<string, string>();
  if (!existsSync(dir)) return m;
  for (const f of readdirSync(dir)) m.set(f, readFileSync(join(dir, f), 'utf8'));
  return m;
}

function fresh(name: string, dir: string, generators: readonly (readonly string[])[], cwd: string): void {
  const before = snapshot(dir);
  for (const g of generators) step(`${name}: ${g.join(' ')}`, 'bun', g, cwd);
  const after = snapshot(dir);
  const changed = [...after.keys()].filter((k) => before.get(k) !== after.get(k));
  if (changed.length > 0) {
    failed++;
    console.error(`✗ ${name}: ${changed.join(', ')} changed; commit the regenerated files`);
  }
}

fresh(
  'brand',
  join(root, 'packages', 'brand', 'generated'),
  [['src/theme.ts'], ['src/wordmark.ts']],
  join(root, 'packages', 'brand'),
);
fresh(
  'plugins',
  join(root, 'packages', 'data', 'generated'),
  [['src/plugins.ts']],
  join(root, 'packages', 'data'),
);
const borerBin =
  process.env['BORER_BIN'] ?? join(root, '..', 'borer', 'target', 'release', isWin ? 'borer.exe' : 'borer');
if (existsSync(borerBin))
  step('data: sync --check', 'bun', ['src/sync.ts', '--check'], join(root, 'packages', 'data'));
else console.warn(`\n! data: no borer binary at ${borerBin}; skipped the snapshot check`);

step('lint', 'bun', ['run', 'lint']);
step('typecheck', 'bun', ['run', 'typecheck']);
step('test', 'bun', ['run', 'test']);
step('knip', 'bun', ['run', 'knip']);
// The build regenerates the route tree; tsc and lint read the committed copy.
const routeTree = join(web, 'src', 'routeTree.gen.ts');
const treeBefore = existsSync(routeTree) ? readFileSync(routeTree, 'utf8') : '';
step('build', 'bun', ['run', 'build'], web);
if (existsSync(routeTree) && readFileSync(routeTree, 'utf8') !== treeBefore) {
  failed++;
  console.error('✗ build: apps/web/src/routeTree.gen.ts changed; commit the regenerated file');
}

// Links
const client = join(web, 'dist', 'client');
if (existsSync(client)) {
  process.stdout.write('\n— links\n');
  const pages = new Set<string>();
  const html: string[] = [];
  const walk = (dir: string): void => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) walk(p);
      else {
        const url = `/${relative(client, p).split(sep).join('/')}`;
        pages.add(url);
        if (n === 'index.html') {
          pages.add(url.slice(0, -'index.html'.length).replace(/(.)\/$/, '$1'));
          html.push(p);
        }
      }
    }
  };
  walk(client);
  let broken = 0;
  for (const f of html) {
    for (const m of readFileSync(f, 'utf8').matchAll(/href="(\/[^"#?]*)/g)) {
      const href = m[1] ?? '';
      if (!pages.has(href)) {
        broken++;
        console.error(`✗ ${relative(client, f)} links to ${href}`);
      }
    }
  }
  if (broken > 0) failed++;
  else console.log(`${String(html.length)} pages, every internal link lands`);
}

// Budget
if (existsSync(join(web, 'dist', 'server', 'server.js'))) {
  process.stdout.write('\n— budget\n');
  const port = 4317;
  const server = spawn('bun', ['run', 'serve.ts'], {
    cwd: web,
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  for (let i = 0; i < 120; i++) {
    const up = await fetch(`http://127.0.0.1:${String(port)}/`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((ok) => setTimeout(ok, 250));
  }
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2.6, isMobile: true });
    const cdp = await page.createCDPSession();
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 40,
      downloadThroughput: 20e6 / 8,
      uploadThroughput: 5e6 / 8,
    });
    let js = 0;
    page.on('response', (r) => {
      if (r.url().endsWith('.js')) js += Number(r.headers()['content-length'] ?? 0);
    });
    await page.evaluateOnNewDocument(() => {
      window.lcp = 0;
      window.cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.lcp = e.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          if ('value' in e && typeof e.value === 'number') window.cls = (window.cls ?? 0) + e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    // The first navigation pays for the browser's socket and emulation setup;
    // warm that, then load / with an empty cache, as a first visit would.
    await page.goto(`http://127.0.0.1:${String(port)}/brand`, { waitUntil: 'load' });
    await page.setCacheEnabled(false);
    const runs: { lcp: number; cls: number; js: number }[] = [];
    for (let i = 0; i < RUNS; i++) {
      js = 0;
      await page.goto(`http://127.0.0.1:${String(port)}/`, { waitUntil: 'networkidle0' });
      runs.push({ ...(await page.evaluate(() => ({ lcp: window.lcp ?? 0, cls: window.cls ?? 0 }))), js });
    }
    const median = (k: 'lcp' | 'cls' | 'js'): number =>
      runs.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(RUNS / 2)] ?? 0;
    const m = { lcp: median('lcp'), cls: median('cls') };
    js = median('js');
    const kb = js / 1024;
    console.log(
      `median of ${String(RUNS)}: LCP ${m.lcp.toFixed(0)} ms, CLS ${m.cls.toFixed(4)}, JS ${kb.toFixed(1)} KB over the wire`,
    );
    if (m.lcp > BUDGET.lcpMs || m.cls > BUDGET.cls || kb > BUDGET.jsKb) {
      failed++;
      console.error(
        `✗ over budget: LCP ≤ ${String(BUDGET.lcpMs)} ms, CLS ${String(BUDGET.cls)}, JS ≤ ${String(BUDGET.jsKb)} KB`,
      );
    }
  } finally {
    await browser.close();
    server.kill();
  }
}

console.log(failed === 0 ? '\n✓ gate passed' : `\n✗ gate failed: ${String(failed)} step(s)`);
process.exit(failed === 0 ? 0 : 1);

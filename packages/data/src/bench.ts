// The head-to-head benchmark borer keeps in scripts/run/vs_ghidra.json,
// which scripts/run/vs_ghidra.py rewrites on every run. Read from borer's
// main branch, so a benchmark merged there reaches the site on its next
// build with no sync:
//
//   bun src/bench.ts    refresh generated/bench.json (kept as it is offline)
//
// BORER_REPO set reads that checkout's copy instead, as sync.ts does.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Bench } from './schema.ts';

const MAIN = 'https://raw.githubusercontent.com/borer-lol/borer/main/scripts/run/vs_ghidra.json';

/** The benchmark: the local checkout's when BORER_REPO names one, else main's. */
export async function bench(): Promise<Bench> {
  const repo = process.env['BORER_REPO'];
  if (repo !== undefined && repo !== '')
    return Bench.parse(JSON.parse(readFileSync(join(repo, 'scripts', 'run', 'vs_ghidra.json'), 'utf8')));
  const res = await fetch(MAIN, { headers: { 'user-agent': 'borer-web-sync' } });
  if (!res.ok) throw new Error(`${MAIN}: ${res.status}`);
  return Bench.parse(await res.json());
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = fileURLToPath(new URL('../generated/bench.json', import.meta.url));
  try {
    writeFileSync(path, `${JSON.stringify(await bench(), null, 2)}\n`);
    console.log(`bench: refreshed ${path}`);
  } catch (e) {
    console.warn(`bench: kept ${path} (${e instanceof Error ? e.message : String(e)})`);
  }
}

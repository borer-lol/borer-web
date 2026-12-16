// The head-to-head benchmark as borer's main branch holds it now, so a new
// run reaches the site with no rebuild. Read on the server only, kept for a
// few minutes, and the copy the build synced stands in whenever GitHub does
// not answer.
import { type Bench, Bench as BenchSchema, bench as built } from '@borer/data';

const SOURCE = 'https://raw.githubusercontent.com/borer-lol/borer/main/scripts/run/vs_ghidra.json';
/** How long a fetched benchmark is used before asking again. */
const KEEP_MS = 5 * 60_000;
/** How long one ask may take before the held copy answers instead. */
const WAIT_MS = 3_000;

let held: { readonly bench: Bench; readonly at: number } | undefined;
let asking: Promise<Bench> | undefined;

async function ask(): Promise<Bench> {
  try {
    const res = await fetch(SOURCE, {
      headers: { 'user-agent': 'borer-web' },
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (!res.ok) throw new Error(`${SOURCE}: ${String(res.status)}`);
    const bench = BenchSchema.parse(await res.json());
    held = { bench, at: Date.now() };
    return bench;
  } catch (e) {
    console.warn(`bench: kept the held copy (${e instanceof Error ? e.message : String(e)})`);
    return held?.bench ?? built;
  } finally {
    asking = undefined;
  }
}

/** The benchmark: fresh from GitHub at most every few minutes, one ask at a time. */
export function liveBench(): Promise<Bench> {
  if (held !== undefined && Date.now() - held.at < KEEP_MS) return Promise.resolve(held.bench);
  asking ??= ask();
  return asking;
}

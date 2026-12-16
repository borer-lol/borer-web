// Every read of borer's facts goes through these server functions. Prerender
// runs them at build; on the deployed server, client navigation calls them. The
// schemas and the synced JSON never reach the browser.

import { type Bench, mcp, plugins, readme, sample, samples, start } from '@borer/data';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { liveBench } from './live.ts';
import { liveReleases } from './releases.ts';

/** The docs sidebar: README sections, the plugin guide, then the generated reference. */
export const getDocsNav = createServerFn({ method: 'GET' }).handler(() => ({
  sections: readme.sections.map((s) => ({ slug: s.slug, title: s.title })),
  plugins: plugins.sections.slice(1).map((s) => ({ slug: s.slug, title: s.title })),
  areas: readme.areas,
}));

/**
 * One page of the plugin guide; no slug is its first page, /docs/plugins.
 * `prev` and `next` carry a null slug for that first page.
 */
export const getPlugin = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string().nullable() }))
  .handler(({ data }) => {
    const i = data.slug === null ? 0 : plugins.sections.findIndex((s, j) => j > 0 && s.slug === data.slug);
    const s = plugins.sections[i];
    if (s === undefined) throw notFound();
    const near = (j: number) => {
      const n = plugins.sections[j];
      return n === undefined ? null : { slug: j === 0 ? null : n.slug, title: n.title };
    };
    return { title: s.title, html: s.html, headings: s.headings, prev: near(i - 1), next: near(i + 1) };
  });

export const getSection = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(({ data }) => {
    const guide = start.sections.find((s) => s.slug === data.slug);
    if (guide !== undefined) {
      return { title: guide.title, html: guide.html, headings: guide.headings, prev: null, next: null };
    }
    const i = readme.sections.findIndex((s) => s.slug === data.slug);
    const s = readme.sections[i];
    if (s === undefined) throw notFound();
    const near = (j: number) => {
      const n = readme.sections[j];
      return n === undefined ? null : { slug: n.slug, title: n.title };
    };
    return { title: s.title, html: s.html, headings: s.headings, prev: near(i - 1), next: near(i + 1) };
  });

const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2 : (s[mid] ?? 0);
};

/** A duration in seconds as the page prints it. */
const secs = (v: number): string =>
  v < 0.01
    ? `${(v * 1000).toFixed(1)} ms`
    : v < 1
      ? `${(v * 1000).toFixed(0)} ms`
      : v < 10
        ? `${v.toFixed(1)} s`
        : `${v.toFixed(0)} s`;

/**
 * borer's median of one benchmark value, as the page prints it, over the
 * binaries it was measured on with a value, and how many those are.
 */
function speed(bench: Bench, get: (r: Bench['rows'][number]) => number | null): { time: string; n: number } {
  const xs = bench.rows.flatMap((r) => {
    const v = r.tool === 'borer' ? get(r) : null;
    return v === null ? [] : [v];
  });
  return { time: secs(median(xs)), n: xs.length };
}

/** Splits "A, B or C" / "A, B and C" into its items. */
const words = (list: string | undefined): string[] =>
  (list ?? '')
    .replace(/\s+/g, ' ')
    .split(/,\s*|\s+(?:and|or)\s+/)
    .map((w) => w.trim())
    .filter((w) => w !== '');

/** The Claude Code plugin's commands: each `/plugin ...` code span in the README's install section. */
const pluginLines = (md: string): string[] => [...md.matchAll(/`(\/plugin [^`]+)`/g)].map((m) => m[1] ?? '');

/** The most used MCP clients, the only ones the home page draws; the rest are counted. */
const POPULAR = ['Claude Code', 'Claude Desktop', 'Codex CLI', 'Cursor', 'VS Code', 'Windsurf', 'Zed'];

export const getHome = createServerFn({ method: 'GET' }).handler(async () => {
  const d = sample('decompile');
  const bench = await liveBench();
  // "every MCP client it finds: A, B, ... and 20 more." in the README's install section.
  const found = words(
    /finds: ([^.]+)\./.exec(readme.sections.find((s) => s.slug === 'install')?.text ?? '')?.[1],
  );
  // The clients the list counts ("20 more") instead of naming.
  const unnamed = Number(/^(\d+) more$/.exec(found.at(-1) ?? '')?.[1] ?? 0);
  const setup = unnamed > 0 ? found.slice(0, -1) : found;
  // Only the popular clients setup finds, so the page never names one it does not.
  const shown = POPULAR.filter((c) => setup.includes(c));
  // The home page's two speed cells, from the benchmark itself: cold start to
  // a function list, and cold start to every function decompiled.
  const ready = speed(bench, (r) => r.readyColdS);
  const whole = speed(bench, (r) => (r.allFps === null ? null : r.readyColdS + r.functions / r.allFps));
  return {
    binary: samples.binary.replace(/^.*[\\/]/, ''),
    version: mcp.server.version,
    ready,
    whole,
    // The build and day the speed cells were measured on: "borer 0.2.1" out of
    // "borer 0.2.1, Ghidra 12.1.4 headless, Java 25.0.3", and the run's date.
    measured: { build: /\bborer [^,\s]+/.exec(bench.versions)?.[0] ?? bench.versions, date: bench.date },
    areas: readme.areas.map((a) => ({
      area: a.area,
      tools: a.tools.map((name) => ({
        name,
        summary: mcp.tools.find((t) => t.name === name)?.description.split(/(?<=\.)\s/)[0] ?? '',
      })),
    })),
    resources: mcp.resources.length,
    // The Claude Code plugin's commands, for the install picker.
    plugin: pluginLines(readme.sections.find((s) => s.slug === 'install')?.markdown ?? ''),
    clients: shown,
    moreClients: setup.length - shown.length + unnamed,
    // "Load a PE, ELF or Mach-O file" in load_binary's own description.
    formats: words(
      /Load an? ([^(]+?) file/.exec(mcp.tools.find((t) => t.name === 'load_binary')?.description ?? '')?.[1],
    ),
    // The README's platforms table: "x86, x86-64", "arm64", "32-bit ARM (A32, Thumb-2)", ...
    arches: readme.platforms.flatMap((p) => words(p.replace(/\s*\(.*\)/, ''))),
    tools: mcp.tools.length,
    // The heavy questions the home page names, as borer's own resource list describes them.
    deep: (['why', 'taint', 'emulate', 'solve', 'devirt', 'unpack', 'diff', 'grep'] as const).map((name) => {
      const r = mcp.resources.find((x) => x.name === name);
      return { name, text: (r?.description ?? '').split(/[:(,;]|\.\s/)[0]?.trim() ?? '' };
    }),
    samples: (['load', 'find', 'summary', 'decompile'] as const).map((id) => {
      const s = sample(id);
      return { id, tool: s.tool, args: s.args, output: s.output };
    }),
    check: (d.output.split('\n').find((l) => l.includes('checked vs binary')) ?? '').replace(
      /^\s*\d+\s+/,
      '',
    ),
    // The numbered straight-line statements: no header comments, `...` elisions or braces.
    pseudo: d.output
      .split('\n')
      .filter((l) => /^\s+\d+\s/.test(l))
      .map((l) => l.replace(/^\s+\d+\s{2}/, ''))
      .filter((l) => !l.startsWith('//') && l.trim() !== '...' && !/[{}]\s*$/.test(l))
      .slice(0, 12),
  };
});

export const getTools = createServerFn({ method: 'GET' }).handler(() => ({
  areas: readme.areas.map((a) => ({
    area: a.area,
    tools: a.tools.map((name) => {
      const t = mcp.tools.find((x) => x.name === name);
      return { name, description: t?.description ?? '', readOnly: t?.readOnly ?? true };
    }),
  })),
}));

export const getTool = createServerFn({ method: 'GET' })
  .validator(z.object({ name: z.string() }))
  .handler(({ data }) => {
    const tool = mcp.tools.find((t) => t.name === data.name);
    if (tool === undefined) throw notFound();
    return { tool, area: readme.areas.find((a) => a.tools.includes(tool.name))?.area ?? '' };
  });

export const getResources = createServerFn({ method: 'GET' }).handler(() => ({ resources: mcp.resources }));

export const getReleases = createServerFn({ method: 'GET' }).handler(async () => ({
  releases: await liveReleases(),
}));

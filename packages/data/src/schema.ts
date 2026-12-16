// The shape of everything `sync` writes. The site and the renders import the
// data through these schemas, so a snapshot that drifts fails at the boundary.
import { z } from 'zod';

/** One tool parameter, flattened from the tool's JSON schema. */
export const Param = z.object({
  name: z.string(),
  description: z.string(),
  /** `string`, `integer`, `boolean`, `number`, `array` or `object`. */
  type: z.string(),
  /** The allowed words, when the parameter is one of a few. */
  values: z.array(z.object({ value: z.string(), description: z.string() })),
  required: z.boolean(),
});
export type Param = z.infer<typeof Param>;

export const Tool = z.object({
  name: z.string(),
  description: z.string(),
  params: z.array(Param),
  readOnly: z.boolean(),
  destructive: z.boolean(),
});
export type Tool = z.infer<typeof Tool>;

export const ResourceTemplate = z.object({
  name: z.string(),
  uri: z.string(),
  description: z.string(),
});
export type ResourceTemplate = z.infer<typeof ResourceTemplate>;

/** A group of tools as borer's README lists them. */
export const ToolArea = z.object({ area: z.string(), tools: z.array(z.string()) });
export type ToolArea = z.infer<typeof ToolArea>;

export const Mcp = z.object({
  server: z.object({ name: z.string(), version: z.string() }),
  tools: z.array(Tool),
  resources: z.array(ResourceTemplate),
});
export type Mcp = z.infer<typeof Mcp>;

/** A heading inside a section, for the table of contents. */
export const Heading = z.object({ id: z.string(), text: z.string(), depth: z.number().int() });
export type Heading = z.infer<typeof Heading>;

/** One `##` section of borer's README, rendered to HTML and kept as Markdown for agents. */
export const Section = z.object({
  slug: z.string(),
  title: z.string(),
  html: z.string(),
  /** The section's body as Markdown, its links pointing at the site's `.md` pages. */
  markdown: z.string(),
  text: z.string(),
  headings: z.array(Heading),
});
export type Section = z.infer<typeof Section>;

/** The plugin guide (content/plugins), one page per section; the first is the overview. */
export const Plugins = z.object({ sections: z.array(Section).min(1) });
export type Plugins = z.infer<typeof Plugins>;

/** A row of the README's comparison table: a measure, then one cell per column. */
export const Benchmark = z.object({ measure: z.string(), values: z.array(z.string()) });

export const Readme = z.object({
  /** The lines above the first section: what borer is. */
  lead: z.string(),
  sections: z.array(Section),
  benchmarks: z.object({ columns: z.array(z.string()), rows: z.array(Benchmark), note: z.string() }),
  /** The README's "what makes it different" list: a bold lead, then the rest. */
  points: z.array(z.object({ title: z.string(), text: z.string() })),
  areas: z.array(ToolArea),
  /** The architecture column of the README's platforms table, one cell per row. */
  platforms: z.array(z.string()),
});
export type Readme = z.infer<typeof Readme>;

/** One real MCP call and borer's answer to it, verbatim. */
export const Sample = z.object({
  id: z.string(),
  tool: z.string(),
  args: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  output: z.string(),
});
export type Sample = z.infer<typeof Sample>;

export const Samples = z.object({ binary: z.string(), samples: z.array(Sample) });
export type Samples = z.infer<typeof Samples>;

/** One tool on one binary in the head-to-head benchmark (scripts/run/vs_ghidra.py). */
export const BenchRow = z.object({
  binary: z.string(),
  mb: z.number(),
  tool: z.enum(['borer', 'ghidra']),
  functions: z.number().int(),
  /** Seconds from starting the tool to answering about the binary's code. */
  readyColdS: z.number(),
  /** The same once the work is kept (Ghidra: reopening its analyzed project). */
  readyWarmS: z.number(),
  decompileP50Ms: z.number(),
  decompileP95Ms: z.number(),
  decompileMeanMs: z.number(),
  /** Every function decompiled, per second; null where it was not run. */
  allFps: z.number().nullable().default(null),
  /** Largest resident memory of the tool's process tree, in MB. */
  peakMb: z.number(),
});
export type BenchRow = z.infer<typeof BenchRow>;

/** The head-to-head benchmark: where and with what it ran, and its rows. */
export const Bench = z.object({
  machine: z.string(),
  versions: z.string(),
  date: z.string(),
  /** Install size in MB, by tool. */
  installMb: z.object({ borer: z.number(), ghidra: z.number() }),
  rows: z.array(BenchRow),
});
export type Bench = z.infer<typeof Bench>;

export const Asset = z.object({ name: z.string(), url: z.url(), size: z.number().int() });

export const Release = z.object({
  tag: z.string(),
  name: z.string(),
  date: z.string(),
  url: z.url(),
  html: z.string(),
  assets: z.array(Asset),
});
export type Release = z.infer<typeof Release>;

export const Releases = z.array(Release);
export type Releases = z.infer<typeof Releases>;

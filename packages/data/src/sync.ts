// Pulls every fact the site shows from where it is true, and writes it to
// generated/ as validated JSON:
//
//   readme.json    borer's README, cut into sections and rendered to HTML,
//                  with the comparison table, the tool areas and the platforms
//   mcp.json       the server's own tools/list and resources/templates/list
//   samples.json   real MCP answers on a fixed binary
//   releases.json  GitHub releases (empty when the repository has none)
//   bench.json     the head-to-head benchmark (bench.ts)
//
//   bun src/sync.ts            write the snapshot
//   bun src/sync.ts --check    fail when the snapshot is not what sync makes
//
// BORER_REPO is the borer checkout (default ../borer), BORER_BIN its binary
// (default target/release/borer), SAMPLE_BIN the binary samples are taken on.
import { type ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Nodes, RootContent, Table } from 'mdast';
import { toString as mdText } from 'mdast-util-to-string';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { z } from 'zod';
import { bench } from './bench.ts';
import { groupSections, renderHtml, renderSections } from './markdown.ts';
import { Mcp, type Param, Readme, Releases, Samples, type Tool } from './schema.ts';

const here = fileURLToPath(new URL('..', import.meta.url));
const out = join(here, 'generated');
const repo = process.env['BORER_REPO'] ?? join(here, '..', '..', '..', 'borer');
const bin =
  process.env['BORER_BIN'] ??
  join(repo, 'target', 'release', process.platform === 'win32' ? 'borer.exe' : 'borer');
const sampleBin = process.env['SAMPLE_BIN'] ?? 'C:\\Windows\\System32\\notepad.exe';

// Markdown

/** Markdown text with its source line breaks folded into spaces. */
const flat = (n: Parameters<typeof mdText>[0]): string => mdText(n).replace(/\s+/g, ' ').trim();

/** Like `flat`, but inline code keeps its backticks so the site can set it as code. */
function coded(n: Nodes): string {
  const marked = structuredClone(n);
  visit(marked, 'inlineCode', (c) => {
    c.value = `\`${c.value}\``;
  });
  return flat(marked);
}

const cells = (t: Table): string[][] => t.children.map((row) => row.children.map((c) => mdText(c).trim()));

async function readme(): Promise<Readme> {
  const md = readFileSync(join(repo, 'README.md'), 'utf8');
  const root = unified().use(remarkParse).use(remarkGfm).parse(md);
  const { lead, groups } = groupSections(root);
  const slugs = new Set(groups.map((g) => g.slug));
  const sections = await renderSections(groups, (slug) => (slugs.has(slug) ? `/docs/${slug}` : undefined));
  const group = (slug: string) => {
    const found = groups.find((g) => g.slug === slug);
    if (found === undefined) throw new Error(`README has no "${slug}" section`);
    return found.nodes;
  };
  const firstTable = (nodes: readonly RootContent[]): Table => {
    const t = nodes.find((n): n is Table => n.type === 'table');
    if (t === undefined) throw new Error('expected a table');
    return t;
  };

  // The README no longer carries a benchmark table: the site reads the live
  // benchmark, so a missing table leaves the columns, rows and note empty.
  const why = group('why-borer');
  const tableAt = why.findIndex((n) => n.type === 'table');
  const whyTable = why[tableAt];
  const [head = [], ...rows] = whyTable?.type === 'table' ? cells(whyTable) : [];
  const note = tableAt < 0 ? undefined : why[tableAt + 1];

  const pointList = why.find((n) => n.type === 'list');
  const points =
    pointList?.type === 'list'
      ? pointList.children.map((li) => {
          const para = li.children[0];
          const strong =
            para?.type === 'paragraph' ? para.children.find((c) => c.type === 'strong') : undefined;
          const title = strong === undefined ? '' : mdText(strong).replace(/\.$/, '');
          return {
            title,
            text: coded(li)
              .slice(flat(strong ?? li).length)
              .trim(),
          };
        })
      : [];

  const areaTable = firstTable(group('quick-start'));
  const areas = areaTable.children.slice(1).map((row) => {
    const [area, tools] = row.children;
    const names: string[] = [];
    if (tools !== undefined) visit(tools, 'inlineCode', (c) => void names.push(c.value));
    return { area: area === undefined ? '' : mdText(area), tools: names };
  });

  const platforms = cells(firstTable(group('platforms')))
    .slice(1)
    .map(([arch = '']) => arch);

  return Readme.parse({
    lead: lead
      .filter((n) => n.type === 'paragraph')
      .map((n) => flat(n))
      .join('\n\n'),
    sections,
    benchmarks: {
      columns: head.slice(1),
      rows: rows.map(([measure = '', ...values]) => ({ measure, values })),
      note: note === undefined ? '' : flat(note),
    },
    points,
    areas,
    platforms,
  });
}

// MCP

/** A JSON-RPC client over borer's stdio, one request at a time. */
class Server {
  private readonly proc: ChildProcessWithoutNullStreams;
  private buffer = '';
  private readonly waiting = new Map<number, (v: unknown) => void>();
  private next = 1;

  constructor(path: string) {
    this.proc = spawn(path, [], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (chunk: string) => {
      this.buffer += chunk;
      let nl = this.buffer.indexOf('\n');
      while (nl >= 0) {
        const line = this.buffer.slice(0, nl).trim();
        this.buffer = this.buffer.slice(nl + 1);
        if (line !== '') this.receive(line);
        nl = this.buffer.indexOf('\n');
      }
    });
  }

  private receive(line: string): void {
    const msg = z
      .object({ id: z.number().optional(), result: z.unknown().optional(), error: z.unknown().optional() })
      .parse(JSON.parse(line));
    if (msg.id === undefined) return;
    const done = this.waiting.get(msg.id);
    this.waiting.delete(msg.id);
    done?.(msg.error === undefined ? msg.result : new Error(JSON.stringify(msg.error)));
  }

  request(method: string, params: object = {}): Promise<unknown> {
    const id = this.next++;
    return new Promise((ok, fail) => {
      this.waiting.set(id, (v) => (v instanceof Error ? fail(v) : ok(v)));
      this.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    });
  }

  notify(method: string): void {
    this.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`);
  }

  close(): void {
    this.proc.stdin.end();
    this.proc.kill();
  }
}

const Choice = z.object({ const: z.string(), description: z.string().default('') });
const Prop = z.object({
  type: z.union([z.string(), z.array(z.string())]).optional(),
  description: z.string().default(''),
  oneOf: z.array(Choice).optional(),
  enum: z.array(z.string()).optional(),
  anyOf: z.array(z.object({ $ref: z.string().optional(), type: z.string().optional() })).optional(),
});
const RawTool = z.object({
  name: z.string(),
  description: z.string().default(''),
  inputSchema: z.object({
    properties: z.record(z.string(), Prop).default({}),
    required: z.array(z.string()).default([]),
    $defs: z.record(z.string(), Prop).default({}),
  }),
  annotations: z
    .object({ readOnlyHint: z.boolean().optional(), destructiveHint: z.boolean().optional() })
    .default({}),
});

function flatten(tool: z.infer<typeof RawTool>): Tool {
  const { properties, required, $defs } = tool.inputSchema;
  const params = Object.entries(properties).map(([name, p]): Param => {
    const ref = p.anyOf?.find((a) => a.$ref !== undefined)?.$ref;
    const def = ref === undefined ? p : ($defs[ref.split('/').at(-1) ?? ''] ?? p);
    const values =
      def.oneOf?.map((c) => ({ value: c.const, description: c.description })) ??
      def.enum?.map((value) => ({ value, description: '' })) ??
      [];
    const type =
      values.length > 0 ? 'string' : ([p.type ?? 'string'].flat().find((t) => t !== 'null') ?? 'string');
    return { name, description: p.description, type, values, required: required.includes(name) };
  });
  return {
    name: tool.name,
    description: tool.description,
    params,
    readOnly: tool.annotations.readOnlyHint ?? false,
    destructive: tool.annotations.destructiveHint ?? false,
  };
}

const Text = z.object({ content: z.array(z.object({ type: z.literal('text'), text: z.string() })) });

async function mcpAndSamples(): Promise<{ mcp: Mcp; samples: Samples }> {
  if (!existsSync(bin)) throw new Error(`no borer binary at ${bin}; build it or set BORER_BIN`);
  const s = new Server(bin);
  try {
    const init = z.object({ serverInfo: z.object({ name: z.string(), version: z.string() }) }).parse(
      await s.request('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'borer-web sync', version: '1' },
      }),
    );
    s.notify('notifications/initialized');
    const tools = z.object({ tools: z.array(RawTool) }).parse(await s.request('tools/list')).tools;
    const templates = z
      .object({
        resourceTemplates: z.array(
          z.object({ name: z.string(), uriTemplate: z.string(), description: z.string().default('') }),
        ),
      })
      .parse(await s.request('resources/templates/list')).resourceTemplates;

    const calls = [
      { id: 'load', tool: 'load_binary', args: { path: sampleBin } },
      {
        id: 'find',
        tool: 'find_function_by_string',
        args: { filter: 'Software\\Microsoft\\Notepad', limit: 5 },
      },
      { id: 'summary', tool: 'function_summary', args: { address: '0x140012a2c' } },
      { id: 'decompile', tool: 'decompile', args: { address: '0x140012a2c', detail: 'skeleton', limit: 22 } },
    ] as const;
    const samples = [];
    for (const c of calls) {
      const res = Text.parse(await s.request('tools/call', { name: c.tool, arguments: c.args }));
      samples.push({ ...c, output: res.content.map((p) => p.text).join('\n'), html: '' });
    }
    return {
      mcp: Mcp.parse({
        server: init.serverInfo,
        tools: tools.map(flatten).sort((a, b) => a.name.localeCompare(b.name)),
        resources: templates.map((t) => ({ name: t.name, uri: t.uriTemplate, description: t.description })),
      }),
      samples: Samples.parse({ binary: sampleBin.split(/[\\/]/).at(-1) ?? sampleBin, samples }),
    };
  } finally {
    s.close();
  }
}

// Releases

const GhRelease = z.object({
  tag_name: z.string(),
  name: z.string().nullable(),
  published_at: z.string().nullable(),
  html_url: z.url(),
  body: z.string().nullable(),
  draft: z.boolean(),
  assets: z.array(z.object({ name: z.string(), browser_download_url: z.url(), size: z.number().int() })),
});

async function releases(): Promise<z.infer<typeof Releases>> {
  const res = await fetch('https://api.github.com/repos/borer-lol/borer/releases?per_page=30', {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'borer-web-sync' },
  });
  if (!res.ok) {
    console.warn(`releases: GitHub answered ${String(res.status)}, writing none`);
    return [];
  }
  const list = z.array(GhRelease).parse(await res.json());
  const outList = [];
  for (const r of list.filter((x) => !x.draft)) {
    const md = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .parse(r.body ?? '');
    const { html } = await renderHtml(md.children, () => undefined);
    outList.push({
      tag: r.tag_name,
      name: r.name ?? r.tag_name,
      date: r.published_at ?? '',
      url: r.html_url,
      html,
      assets: r.assets.map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size })),
    });
  }
  return Releases.parse(outList);
}

// Write or check

const { mcp, samples } = await mcpAndSamples();
const doc = await readme();
const listed = new Set(doc.areas.flatMap((a) => a.tools));
const served = new Set(mcp.tools.map((t) => t.name));
const drift = [...listed.symmetricDifference(served)];
if (drift.length > 0) throw new Error(`README tool areas and tools/list disagree on: ${drift.join(', ')}`);
const files: Record<string, unknown> = {
  'readme.json': doc,
  'mcp.json': mcp,
  'samples.json': samples,
  'releases.json': await releases(),
  'bench.json': await bench(),
};

const check = process.argv.includes('--check');
mkdirSync(out, { recursive: true });
let stale = 0;
for (const [name, value] of Object.entries(files)) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  const path = join(out, name);
  if (check) {
    const same = existsSync(path) && readFileSync(path, 'utf8') === text;
    if (!same) {
      stale++;
      console.error(`stale: generated/${name}; run bun run sync`);
    }
  } else {
    writeFileSync(path, text);
    console.log(`wrote generated/${name}`);
  }
}
if (stale > 0) process.exit(1);

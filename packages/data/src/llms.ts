// The site for agents: every docs page as Markdown, an llms.txt index
// (llmstxt.org), the whole reference in one llms-full.txt, and the server's own
// tools/list and resource templates as JSON. Built from the same synced facts
// as the HTML pages, so the two never disagree.
import { mcp, plugins, readme, samples, start } from './index.ts';
import type { Param, Tool } from './schema.ts';

const sections = [...start.sections, ...readme.sections];
const REPO = 'https://github.com/borer-lol/borer';

/** The first sentence of a text, for a one-line summary. */
const sentence = (text: string): string =>
  (
    text
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=\.)\s/)[0] ?? ''
  ).trim();

/** A table cell: one line, pipes escaped. */
const cell = (text: string): string => text.replace(/\s+/g, ' ').replaceAll('|', '\\|').trim();

/**
 * A section's one-line summary: the first sentence of prose that stands on its
 * own (not a lead-in ending in a colon); else the subheadings it covers; else
 * its first list item.
 */
const lede = (markdown: string, headings: readonly string[], fallback: string): string => {
  const plain = (b: string) =>
    sentence(
      b
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/\*\*/g, '')
        .replace(/^[-*]\s+/, ''),
    );
  const blocks = markdown.split(/\n{2,}/).map((b) => b.trim());
  const prose = blocks
    .filter((b) => !/^(```|\||[-*] |\d+\. |#|>)/.test(b))
    .map(plain)
    .find((t) => t !== '' && !t.endsWith(':'));
  if (prose !== undefined) return prose;
  if (headings.length > 0) return `Covers ${headings.join(', ')}.`;
  const item = blocks.find((b) => /^[-*] /.test(b));
  return item === undefined ? fallback : plain(item.split(/\n(?=[-*] )/)[0] ?? item);
};

const areaOf = (tool: Tool): string => readme.areas.find((a) => a.tools.includes(tool.name))?.area ?? '';

const safety = (tool: Tool): string =>
  tool.readOnly ? 'read-only' : tool.destructive ? 'changes state' : 'writes; dry-run unless dry_run=false';

/** A tools/call request with the tool's required parameters filled with placeholders. */
const call = (tool: Tool): string =>
  JSON.stringify(
    {
      name: tool.name,
      arguments: Object.fromEntries(
        tool.params.filter((p) => p.required).map((p) => [p.name, p.type === 'integer' ? 0 : `<${p.name}>`]),
      ),
    },
    null,
    2,
  );

const paramRow = (p: Param): string => {
  const values = p.values
    .map((v) => `\`${v.value}\`${v.description === '' ? '' : `: ${v.description.replace(/\.$/, '')}`}`)
    .join('; ');
  return `| \`${p.name}\` | ${p.type} | ${p.required ? 'yes' : 'no'} | ${cell(p.description)}${values === '' ? '' : ` Values: ${cell(values)}`} |`;
};

/** One tool's page: what it does, whether it changes anything, its parameters and a call. */
function toolPage(tool: Tool, depth: number): string {
  const h = '#'.repeat(depth);
  return [
    `${h} ${tool.name}`,
    '',
    `Area: ${areaOf(tool)}. Safety: ${safety(tool)}.`,
    '',
    tool.description,
    '',
    `${h}# Parameters`,
    '',
    tool.params.length === 0
      ? 'None.'
      : [
          '| Name | Type | Required | Description |',
          '| --- | --- | --- | --- |',
          ...tool.params.map(paramRow),
        ].join('\n'),
    '',
    `${h}# Call`,
    '',
    '```json',
    call(tool),
    '```',
  ].join('\n');
}

/** The resource templates, each with what it answers. */
function resourcesPage(depth: number): string {
  const h = '#'.repeat(depth);
  return [
    `${h} Resources`,
    '',
    `${String(mcp.resources.length)} URI templates for the heavier questions. Read one with \`resources/read\`, or pass the URI to the \`query\` tool from a client without resource support. \`borer://help/{name}\` explains any of them with an example.`,
    '',
    ...mcp.resources.flatMap((r) => [`${h}# \`${r.uri}\``, '', r.description, '']),
  ]
    .join('\n')
    .trim();
}

/** Where a plugin guide page lives: the first at /docs/plugins, the rest below it. */
const pluginHref = (i: number, slug: string): string => (i === 0 ? '/docs/plugins' : `/docs/plugins/${slug}`);

/** The tools grouped by the README's areas, one line each. */
function toolIndex(depth: number, link: (name: string) => string): string {
  const h = '#'.repeat(depth);
  return readme.areas
    .map((a) =>
      [
        `${h} ${a.area}`,
        '',
        ...a.tools.map((name) => {
          const t = mcp.tools.find((x) => x.name === name);
          return `- [${name}](${link(name)}): ${sentence(t?.description ?? '')}`;
        }),
      ].join('\n'),
    )
    .join('\n\n');
}

/** Real answers on a fixed binary, so an agent sees what borer's output looks like. */
function sessionPage(depth: number): string {
  const h = '#'.repeat(depth);
  return [
    `${h} Example session`,
    '',
    `Real answers on \`${samples.binary.replace(/^.*[\\/]/, '')}\`, as an agent receives them.`,
    '',
    ...samples.samples.flatMap((s) => [
      `${h}# ${s.tool}`,
      '',
      '```json',
      JSON.stringify({ name: s.tool, arguments: s.args }),
      '```',
      '',
      '```text',
      s.output.trimEnd(),
      '```',
      '',
    ]),
  ]
    .join('\n')
    .trim();
}

/** One searchable page: where it is, its title, what kind it is, and its text. */
export interface SearchEntry {
  readonly href: string;
  readonly title: string;
  readonly kind: 'Docs' | 'Tool' | 'Resource';
  readonly text: string;
}

/** What site search looks through: every docs page, tool and resource. */
export const searchIndex = (): SearchEntry[] => [
  ...sections.map((s) => ({
    href: `/docs/${s.slug}`,
    title: s.title,
    kind: 'Docs' as const,
    text: s.text,
  })),
  ...plugins.sections.map((s, i) => ({
    href: pluginHref(i, s.slug),
    title: s.title,
    kind: 'Docs' as const,
    text: s.text,
  })),
  ...mcp.tools.map((t) => ({
    href: `/docs/tools/${t.name}`,
    title: t.name,
    kind: 'Tool' as const,
    text: t.description,
  })),
  ...mcp.resources.map((r) => ({
    href: '/docs/resources',
    title: r.uri,
    kind: 'Resource' as const,
    text: r.description,
  })),
];

/** Every file, by its URL path on the site. */
export function llmsFiles(): ReadonlyMap<string, string> {
  const files = new Map<string, string>();
  const name = mcp.server.name;
  const version = mcp.server.version;

  for (const s of sections) files.set(`/docs/${s.slug}.md`, `# ${s.title}\n\n${s.markdown}\n`);
  for (const [i, s] of plugins.sections.entries())
    files.set(`${pluginHref(i, s.slug)}.md`, `# ${s.title}\n\n${s.markdown}\n`);
  for (const t of mcp.tools) files.set(`/docs/tools/${t.name}.md`, `${toolPage(t, 1)}\n`);
  files.set(
    '/docs/tools.md',
    `# Tools\n\n${String(mcp.tools.length)} tools, from the server's own \`tools/list\`.\n\n${toolIndex(2, (n) => `/docs/tools/${n}.md`)}\n`,
  );
  files.set('/docs/resources.md', `${resourcesPage(1)}\n`);
  files.set('/docs/session.md', `${sessionPage(1)}\n`);

  files.set(
    '/llms.txt',
    [
      `# ${name}`,
      '',
      `> ${readme.lead}`,
      '',
      `Version ${version}. ${String(mcp.tools.length)} MCP tools and ${String(mcp.resources.length)} resource templates. Every page below is plain Markdown; [llms-full.txt](/llms-full.txt) has all of it in one file, and [mcp.json](/mcp.json) is the server's tools/list and resource templates as JSON.`,
      '',
      '## Docs',
      '',
      ...sections.map(
        (s) =>
          `- [${s.title}](/docs/${s.slug}.md): ${lede(
            s.markdown,
            s.headings.map((x) => x.text),
            s.title,
          )}`,
      ),
      '- [Example session](/docs/session.md): Real tool calls and their answers on a fixed binary.',
      '',
      '## Plugins',
      '',
      ...plugins.sections.map(
        (s, i) =>
          `- [${s.title}](${pluginHref(i, s.slug)}.md): ${lede(
            s.markdown,
            s.headings.map((x) => x.text),
            s.title,
          )}`,
      ),
      '',
      '## Reference',
      '',
      `- [Tools](/docs/tools.md): All ${String(mcp.tools.length)} tools by area, each linking to its parameters and a call.`,
      `- [Resources](/docs/resources.md): All ${String(mcp.resources.length)} borer:// URI templates and what each answers.`,
      '',
      toolIndex(2, (n) => `/docs/tools/${n}.md`),
      '',
      '## Optional',
      '',
      '- [llms-full.txt](/llms-full.txt): Every page above in one file.',
      '- [mcp.json](/mcp.json): tools/list and resources/templates/list, as the server sends them.',
      `- [Source](${REPO}): The repository.`,
      '',
    ].join('\n'),
  );

  files.set(
    '/llms-full.txt',
    [
      `# ${name} ${version}`,
      '',
      `> ${readme.lead}`,
      '',
      ...sections.flatMap((s) => [`## ${s.title}`, '', s.markdown, '']),
      sessionPage(2),
      '',
      ...plugins.sections.flatMap((s) => [`## ${s.title}`, '', s.markdown, '']),
      '',
      '## Tool reference',
      '',
      ...mcp.tools.flatMap((t) => [toolPage(t, 3), '']),
      resourcesPage(2),
      '',
    ].join('\n'),
  );

  files.set('/search.json', JSON.stringify(searchIndex()));
  files.set(
    '/mcp.json',
    `${JSON.stringify({ server: mcp.server, tools: mcp.tools, resources: mcp.resources }, null, 2)}\n`,
  );
  return files;
}

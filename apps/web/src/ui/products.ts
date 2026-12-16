/** Links to the guides in packages/data/content/start.md. */
export const PRODUCTS = [
  {
    slug: 'desktop',
    label: 'Desktop',
    title: 'Desktop app',
    art: 'app',
    summary: 'Open a file, browse functions and compare views in a native workspace.',
  },
  {
    slug: 'cli',
    label: 'CLI',
    title: 'Command line',
    art: 'cli',
    summary: 'Install the executable and run borer from a terminal or script.',
  },
  {
    slug: 'mcp',
    label: 'MCP',
    title: 'MCP server',
    art: 'mcp',
    summary: 'Connect an AI client and browse the tools and resources it can use.',
  },
] as const;

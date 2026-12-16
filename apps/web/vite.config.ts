import { readFileSync } from 'node:fs';
import { llmsFiles } from '@borer/data/llms';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const MARKDOWN = 'text/markdown; charset=utf-8';

/** The installers, at the short paths their one-line commands use. */
const installers = (): ReadonlyMap<string, string> =>
  new Map([
    ['/install', readFileSync(new URL('./install/install.sh', import.meta.url), 'utf8')],
    ['/install.ps1', readFileSync(new URL('./install/install.ps1', import.meta.url), 'utf8')],
  ]);

/**
 * Plain files beside the pages: the installers and the site for agents
 * (llms.txt, the .md pages, mcp.json). Served in dev, written into the client build.
 */
function llms(): Plugin {
  const files = new Map([...llmsFiles(), ...installers()]);
  return {
    name: 'borer-llms',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body = files.get((req.url ?? '').split('?')[0] ?? '');
        if (body === undefined) return next();
        const url = req.url ?? '';
        res.setHeader(
          'content-type',
          url.endsWith('.json')
            ? 'application/json'
            : url.endsWith('.md')
              ? MARKDOWN
              : 'text/plain; charset=utf-8',
        );
        res.end(body);
      });
    },
    generateBundle() {
      if (this.environment.name !== 'client') return;
      for (const [path, body] of files)
        this.emitFile({ type: 'asset', fileName: path.slice(1), source: body });
    },
  };
}

export default defineConfig({
  // The site's own address, for its install commands (SITE_URL overrides it, for a preview).
  define: { 'import.meta.env.SITE_URL': JSON.stringify(process.env['SITE_URL'] ?? 'https://borer.lol') },
  plugins: [
    tailwindcss(),
    llms(),
    tanstackStart({
      prerender: { enabled: true, crawlLinks: true, failOnError: true, autoStaticPathsDiscovery: true },
      server: { build: { inlineCss: true } },
    }),
    react(),
  ],
});

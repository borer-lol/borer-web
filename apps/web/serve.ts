// The production server: what Railway runs after `bun run build`.
//
// Prerendered pages and hashed assets are served from dist/client, compressed
// once at startup (brotli and gzip) and kept in memory. A docs page the README
// dropped answers with a permanent redirect to the page that covers it now
// (moved.ts). Anything else, the server functions client navigation calls and
// the pages showing the live benchmark among it, goes to Start's handler.
// PORT comes from the environment, as Railway sets it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { z } from 'zod';
import { movedTo } from './moved.ts';
import { requestPath } from './request-path.ts';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const client = join(dist, 'client');
const port = z.coerce.number().int().positive().default(3000).parse(process.env['PORT']);

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.ps1': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.xml', '.txt', '.md', '.ps1', '.svg']);

interface File {
  readonly type: string;
  readonly cache: string;
  readonly raw: Buffer;
  readonly br?: Buffer;
  readonly gz?: Buffer;
}

/** Every file under dist/client by URL path; `/docs/x/index.html` also answers `/docs/x`. */
function load(): Map<string, File> {
  const files = new Map<string, File>();
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      const ext = extname(name);
      const raw = readFileSync(path);
      const url = `/${relative(client, path).split(sep).join('/')}`;
      const zip = COMPRESSIBLE.has(ext) || name === 'install';
      const file: File = {
        // `/install` is the shell installer, served as text like its `.ps1` twin.
        type: TYPES[ext] ?? (name === 'install' ? 'text/plain; charset=utf-8' : 'application/octet-stream'),
        cache: url.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=0, must-revalidate',
        raw,
        ...(zip
          ? {
              br: brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }),
              gz: gzipSync(raw, { level: 9 }),
            }
          : {}),
      };
      files.set(url, file);
      if (name === 'index.html') files.set(url.slice(0, -'index.html'.length).replace(/(.)\/$/, '$1'), file);
    }
  };
  walk(client);
  return files;
}

const files = load();
/**
 * Pages that show the benchmark or the releases: Start renders them per
 * request, so they read what borer's GitHub holds now (src/server/live.ts,
 * src/server/releases.ts), not the build's.
 */
const LIVE = new Set(['/', '/docs', '/docs/', '/sponsor', '/sponsor/', '/changelog', '/changelog/']);
const { default: start } = z
  .object({
    default: z.object({ fetch: z.custom<(r: Request) => Promise<Response>>((f) => typeof f === 'function') }),
  })
  .parse(await import(new URL('./dist/server/server.js', import.meta.url).href));

function sendFile(req: IncomingMessage, res: ServerResponse, f: File): void {
  const accept = String(req.headers['accept-encoding'] ?? '');
  const [body, encoding] =
    f.br !== undefined && accept.includes('br')
      ? [f.br, 'br']
      : f.gz !== undefined && accept.includes('gzip')
        ? [f.gz, 'gzip']
        : [f.raw, undefined];
  res.writeHead(200, {
    'content-type': f.type,
    'cache-control': f.cache,
    'content-length': body.length,
    vary: 'accept, accept-encoding',
    ...(encoding === undefined ? {} : { 'content-encoding': encoding }),
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function readBody(req: IncomingMessage): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((ok, fail) => {
    const parts: Buffer[] = [];
    req.on('data', (c: Buffer) => parts.push(c));
    req.on('end', () => ok(Uint8Array.from(Buffer.concat(parts))));
    req.on('error', fail);
  });
}

async function toStart(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers))
    if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const request = new Request(url, {
    method: req.method ?? 'GET',
    headers,
    ...(hasBody ? { body: await readBody(req) } : {}),
  });
  const response = await start.fetch(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body !== null) {
    const reader = response.body.getReader();
    for (let r = await reader.read(); !r.done; r = await reader.read()) res.write(r.value);
  }
  res.end();
}

/**
 * The Markdown twin of a page, for a client that asks for Markdown first
 * (`Accept: text/markdown`): `/docs/x` answers with `/docs/x.md`, `/` with llms.txt.
 */
function markdownFor(req: IncomingMessage, path: string): File | undefined {
  const accept = String(req.headers.accept ?? '');
  const md = accept.indexOf('text/markdown');
  const html = accept.indexOf('text/html');
  if (md < 0 || (html >= 0 && html < md)) return undefined;
  return path === '/' ? files.get('/llms.txt') : files.get(`${path.replace(/\/$/, '')}.md`);
}

createServer((req, res) => {
  const path = requestPath(req.url);
  if (path === undefined) {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('bad request: the path cannot be decoded\n');
    return;
  }
  const f =
    req.method === 'GET' || req.method === 'HEAD'
      ? (markdownFor(req, path) ?? (LIVE.has(path) ? undefined : files.get(path)))
      : undefined;
  if (f !== undefined) {
    sendFile(req, res, f);
    return;
  }
  const moved = movedTo(path);
  if (moved !== undefined) {
    res.writeHead(301, { location: moved, 'content-length': 0 });
    res.end();
    return;
  }
  toStart(req, res).catch((e: unknown) => {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(port, () => console.log(`borer-web on :${String(port)} (${String(files.size)} static paths)`));

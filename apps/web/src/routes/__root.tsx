import social from '@borer/brand/assets/banner/social-preview.jpg?url';
import icon32 from '@borer/brand/assets/logo/icon-32.png?url';
import icon256 from '@borer/brand/assets/logo/icon-256.png?url';
import { HEADLINE, INTRO, SHARE, SUMMARY } from '@borer/brand/copy';
import { metal } from '@borer/brand/tokens';
import mono400 from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2?url';
import sans400 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?url';
import sans500 from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2?url';
import { createRootRoute, HeadContent, Link, Outlet, Scripts } from '@tanstack/react-router';
import styles from '../styles.css?url';
import { Mascot } from '../ui/mascot.tsx';
import { Shell } from '../ui/shell.tsx';

const DESCRIPTION = `${INTRO} ${SUMMARY}`;

/** The site's address: share cards need absolute URLs. */
const SITE = import.meta.env.SITE_URL;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: `borer: ${HEADLINE}` },
      { name: 'description', content: DESCRIPTION },
      // The metal's darker stop: the accent bar of a shared link's embed.
      { name: 'theme-color', content: metal.dark[2] },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'borer' },
      { property: 'og:url', content: SITE },
      { property: 'og:title', content: HEADLINE },
      { property: 'og:description', content: SHARE },
      { property: 'og:image', content: `${SITE}${social}` },
      { property: 'og:image:type', content: 'image/jpeg' },
      { property: 'og:image:width', content: '1280' },
      { property: 'og:image:height', content: '640' },
      { property: 'og:image:alt', content: `borer: ${HEADLINE}` },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: HEADLINE },
      { name: 'twitter:description', content: SHARE },
      { name: 'twitter:image', content: `${SITE}${social}` },
    ],
    links: [
      ...[sans400, sans500, mono400].map((href) => ({
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        href,
        crossOrigin: 'anonymous' as const,
      })),
      { rel: 'stylesheet', href: styles },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: icon32 },
      { rel: 'apple-touch-icon', href: icon256 },
      // For agents: the whole site as plain text (llmstxt.org).
      { rel: 'alternate', type: 'text/plain', href: '/llms.txt', title: 'llms.txt' },
    ],
    // Set before first paint, so drawings start undrawn only when JS will draw them.
    scripts: [{ children: "document.documentElement.classList.add('js')" }],
  }),
  component: Root,
  notFoundComponent: NotFound,
});

function Root() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <Shell>
          <Outlet />
        </Shell>
        <Scripts />
      </body>
    </html>
  );
}

function NotFound() {
  return (
    <div className="px-5 py-32 sm:px-10">
      <Mascot className="mb-8" />
      <p className="font-mono text-mute text-sm">404</p>
      <h1 className="mt-3 font-medium text-3xl tracking-tight">Nothing at this address.</h1>
      <p className="mt-4 text-soft">
        Try the{' '}
        <Link to="/docs" className="text-fg underline decoration-dim underline-offset-4">
          docs
        </Link>{' '}
        or press <kbd className="rounded border border-line px-1 text-xs">S</kbd> to search.
      </p>
    </div>
  );
}

import { createFileRoute } from '@tanstack/react-router';
import { getReleases } from '../server/content.ts';
import { DocPage, Html } from '../ui/page.tsx';
import { REPO } from '../ui/shell.tsx';

export const Route = createFileRoute('/changelog')({
  loader: () => getReleases(),
  head: () => ({ meta: [{ title: 'Changelog · borer' }] }),
  component: Changelog,
});

function Changelog() {
  const { releases } = Route.useLoaderData();
  return (
    <DocPage title="Changelog" toc={releases.map((r) => ({ id: r.tag, text: r.tag }))}>
      {releases.length === 0 ? (
        <p className="text-soft leading-relaxed">
          No releases are published yet. Build from source as the install guide says, or follow the{' '}
          <a
            href={`${REPO}/commits/main`}
            className="text-fg underline decoration-dim underline-offset-4"
            rel="noreferrer"
          >
            commits on main
          </a>
          .
        </p>
      ) : (
        releases.map((r) => (
          <section key={r.tag} id={r.tag} className="mb-16 scroll-mt-20">
            <div className="flex items-baseline justify-between gap-4 border-line border-b pb-3">
              <h2 className="font-medium text-fg text-xl">{r.name}</h2>
              <time className="font-mono text-mute text-sm" dateTime={r.date}>
                {r.date.slice(0, 10)}
              </time>
            </div>
            <div className="mt-6">
              <Html html={r.html} />
            </div>
            <a
              href={r.more}
              className="mt-6 inline-block text-mute text-sm underline decoration-dim underline-offset-4 hover:text-fg"
              rel="noreferrer"
            >
              Full changelog on GitHub
            </a>
          </section>
        ))
      )}
    </DocPage>
  );
}

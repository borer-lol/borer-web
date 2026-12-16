import { INTRO, SUMMARY } from '@borer/brand/copy';
import { createFileRoute, Link } from '@tanstack/react-router';
import { getHome } from '../../server/content.ts';
import { DocPage } from '../../ui/page.tsx';

export const Route = createFileRoute('/docs/')({
  loader: () => getHome(),
  head: () => ({ meta: [{ title: 'Docs · borer' }] }),
  component: Intro,
});

function Intro() {
  const d = Route.useLoaderData();
  return (
    <DocPage title="borer" toc={[]}>
      <div className="space-y-5 text-soft leading-relaxed">
        <p>{INTRO}</p>
        <p>{SUMMARY}</p>
      </div>
      <div className="mt-12 grid gap-3 sm:grid-cols-2">
        {d.points.map((p) => (
          <div key={p.title} className="rounded-xl border border-line p-6">
            <p className="font-medium text-fg">{p.title}</p>
            <p className="mt-2 text-soft text-sm leading-relaxed">{p.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link
          to="/docs/$slug"
          params={{ slug: 'install' }}
          className="text-fg underline decoration-dim underline-offset-4"
        >
          Install
        </Link>
        <Link
          to="/docs/$slug"
          params={{ slug: 'quick-start' }}
          className="text-fg underline decoration-dim underline-offset-4"
        >
          Quick start
        </Link>
        <Link to="/docs/plugins" className="text-fg underline decoration-dim underline-offset-4">
          Write a plugin
        </Link>
        <Link to="/docs/tools" className="text-fg underline decoration-dim underline-offset-4">
          Tool reference
        </Link>
      </div>
    </DocPage>
  );
}

import { createFileRoute } from '@tanstack/react-router';
import { getResources } from '../../server/content.ts';
import { Ticks } from '../../ui/code.tsx';
import { DocPage } from '../../ui/page.tsx';

export const Route = createFileRoute('/docs/resources')({
  loader: () => getResources(),
  head: () => ({
    meta: [{ title: 'Resources · borer' }],
    links: [{ rel: 'alternate', type: 'text/markdown', href: '/docs/resources.md' }],
  }),
  component: Resources,
});

function Resources() {
  const { resources } = Route.useLoaderData();
  return (
    <DocPage title="Resources" toc={[]}>
      <p className="text-soft leading-relaxed">
        The heavier questions, read by URI through <code className="text-fg">resources/read</code>, or through
        the <code className="text-fg">query</code> tool from a client without resource support. Read from the
        server's own <code className="text-fg">resources/templates/list</code>.
      </p>
      <div className="mt-10 border-line border-t">
        {resources.map((r) => (
          <div
            key={r.uri}
            className="grid gap-1 border-line border-b py-3.5 sm:grid-cols-[300px_1fr] sm:gap-6"
          >
            <code className="break-all text-fg text-sm">{r.uri}</code>
            <span className="text-soft text-sm leading-relaxed">
              <Ticks text={r.description} />
            </span>
          </div>
        ))}
      </div>
    </DocPage>
  );
}

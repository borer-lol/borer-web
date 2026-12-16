import { createFileRoute, Link } from '@tanstack/react-router';
import { useRef } from 'react';
import { getTool } from '../../../server/content.ts';
import { CodeBlock, Ticks, useCopy } from '../../../ui/code.tsx';
import { DocPage } from '../../../ui/page.tsx';

export const Route = createFileRoute('/docs/tools/$name')({
  loader: ({ params }) => getTool({ data: { name: params.name } }),
  head: ({ loaderData, params }) => ({
    meta: [{ title: loaderData === undefined ? 'borer' : `${loaderData.tool.name} · borer` }],
    links: [{ rel: 'alternate', type: 'text/markdown', href: `/docs/tools/${params.name}.md` }],
  }),
  component: Tool,
});

function Tool() {
  const { tool, area } = Route.useLoaderData();
  const call = useRef<HTMLDivElement>(null);
  useCopy(call);
  const example = Object.fromEntries(
    tool.params.filter((p) => p.required).map((p) => [p.name, p.type === 'integer' ? 0 : '…']),
  );
  return (
    <DocPage title={tool.name} toc={[]}>
      <p className="text-mute text-sm">
        <Link to="/docs/tools" className="hover:text-fg">
          Tools
        </Link>{' '}
        / {area} ·{' '}
        {tool.readOnly ? 'read-only' : tool.destructive ? 'changes state' : 'writes, dry-run by default'}
      </p>
      <p className="mt-6 text-lg text-soft leading-relaxed">
        <Ticks text={tool.description} />
      </p>

      <h2 className="mt-12 font-medium text-fg text-lg">Parameters</h2>
      {tool.params.length === 0 ? (
        <p className="mt-4 text-soft">None.</p>
      ) : (
        <div className="mt-4 border-line border-t">
          {tool.params.map((p) => (
            <div
              key={p.name}
              className="grid gap-2 border-line border-b py-4 sm:grid-cols-[200px_1fr] sm:gap-6"
            >
              <div className="font-mono text-sm">
                <span className="text-fg">{p.name}</span>
                <span className="ml-2 text-mute">{p.type}</span>
                {p.required ? <span className="ml-2 text-soft">required</span> : null}
              </div>
              <div className="text-soft text-sm leading-relaxed">
                <p>
                  <Ticks text={p.description} />
                </p>
                {p.values.length === 0 ? null : (
                  <ul className="mt-2 space-y-1">
                    {p.values.map((v) => (
                      <li key={v.value}>
                        <code className="text-fg">{v.value}</code>
                        {v.description === '' ? null : (
                          <span className="text-mute">
                            {' — '}
                            <Ticks text={v.description} />
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-12 font-medium text-fg text-lg">Call</h2>
      <div ref={call} className="prose-borer mt-4">
        <CodeBlock lang="json" code={JSON.stringify({ name: tool.name, arguments: example }, null, 2)} />
      </div>
    </DocPage>
  );
}

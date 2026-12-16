import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { ProductIcon } from '../../ui/icon.tsx';
import { DocPage } from '../../ui/page.tsx';
import { PRODUCTS } from '../../ui/products.ts';

export const Route = createFileRoute('/docs/')({
  head: () => ({ meta: [{ title: 'Docs · borer' }] }),
  component: Intro,
});

function Intro() {
  return (
    <DocPage title="Documentation" toc={[]}>
      <p className="max-w-[57ch] text-lg text-soft leading-relaxed">
        Choose how you want to use borer. The desktop app, command line and MCP server share one Rust engine.
      </p>
      <nav aria-label="Getting started" className="mt-8 divide-y divide-line rounded-2xl border border-line">
        {PRODUCTS.map(({ slug, title, summary }) => (
          <Link
            key={slug}
            to="/docs/$slug"
            params={{ slug }}
            className="group flex items-center gap-4 px-5 py-5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-raised sm:gap-6 sm:px-7 sm:py-6"
          >
            <span className="shrink-0 text-soft group-hover:text-fg">
              <ProductIcon name={slug} size={23} />
            </span>
            <div>
              <h2 className="font-medium text-lg">{title}</h2>
              <p className="mt-1 text-[15px] text-soft leading-relaxed">{summary}</p>
            </div>
            <ArrowRight
              aria-hidden
              size={17}
              className="ml-auto shrink-0 text-soft group-hover:text-fg motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
            />
          </Link>
        ))}
      </nav>
      <h2 className="mt-12 font-medium text-xl tracking-tight">Reference</h2>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-soft">
        <Link to="/docs/$slug" params={{ slug: 'platforms' }} className="hover:text-fg">
          File formats and platforms
        </Link>
        <Link to="/docs/tools" className="hover:text-fg">
          Tools
        </Link>
        <Link to="/docs/resources" className="hover:text-fg">
          Resources
        </Link>
        <Link to="/docs/plugins" className="hover:text-fg">
          Plugins
        </Link>
      </div>
    </DocPage>
  );
}

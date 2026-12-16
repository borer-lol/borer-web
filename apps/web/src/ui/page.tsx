// A docs page: the article in the middle and, when it has headings, a table of
// contents on the right, as Zed's docs lay it out.
import { type ReactNode, useRef } from 'react';
import { useCopy } from './code.tsx';

export interface Toc {
  readonly id: string;
  readonly text: string;
}

export function DocPage({
  title,
  toc,
  children,
}: {
  readonly title: string;
  readonly toc: readonly Toc[];
  readonly children: ReactNode;
}) {
  return (
    <div className="grid xl:grid-cols-[1fr_220px]">
      <article className="min-w-0 px-5 py-12 sm:px-10">
        <h1 className="font-medium text-3xl tracking-tight">{title}</h1>
        <div className="mt-8 max-w-3xl">{children}</div>
      </article>
      {toc.length === 0 ? null : (
        <aside className="hidden xl:block">
          <nav className="sticky top-14 px-5 py-12 text-sm">
            <p className="mb-3 text-mute text-xs">On this page</p>
            {toc.map((h) => (
              <a key={h.id} href={`#${h.id}`} className="block py-1 text-soft hover:text-fg">
                {h.text}
              </a>
            ))}
          </nav>
        </aside>
      )}
    </div>
  );
}

/** The links to the pages before and after this one, under its text; `null` for none. */
export function PrevNext({ prev, next }: { readonly prev: ReactNode; readonly next: ReactNode }) {
  return (
    <div className="mt-16 flex justify-between gap-4 border-line border-t pt-6 text-sm">
      {prev ?? <span />}
      {next}
    </div>
  );
}

/** The class of a prev or next link. */
export const NEAR = 'text-soft hover:text-fg';

/** HTML rendered from Markdown at build time: borer's README, or the plugin guide. */
export function Html({ html }: { readonly html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useCopy(ref);
  // biome-ignore lint/security/noDangerouslySetInnerHtml: rendered at build from borer's README or this repository's guide, not user input
  return <div ref={ref} className="prose-borer" dangerouslySetInnerHTML={{ __html: html }} />;
}

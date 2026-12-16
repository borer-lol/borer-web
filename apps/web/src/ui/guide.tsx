// A page of the plugin guide (packages/data/content/plugins): its HTML, its
// table of contents, and links to the pages before and after it. The first
// page lives at /docs/plugins, the rest at /docs/plugins/<slug>.
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { DocPage, Html, NEAR, PrevNext, type Toc } from './page.tsx';

/** A neighbouring page; a null slug is the guide's first page. */
interface Near {
  readonly slug: string | null;
  readonly title: string;
}

/** A link to one page of the guide. */
function GuideLink({ near, children }: { readonly near: Near; readonly children: ReactNode }) {
  return near.slug === null ? (
    <Link to="/docs/plugins" className={NEAR}>
      {children}
    </Link>
  ) : (
    <Link to="/docs/plugins/$slug" params={{ slug: near.slug }} className={NEAR}>
      {children}
    </Link>
  );
}

export function GuidePage({
  page,
}: {
  readonly page: {
    readonly title: string;
    readonly html: string;
    readonly headings: readonly Toc[];
    readonly prev: Near | null;
    readonly next: Near | null;
  };
}) {
  return (
    <DocPage title={page.title} toc={page.headings}>
      <Html html={page.html} />
      <PrevNext
        prev={page.prev === null ? null : <GuideLink near={page.prev}>← {page.prev.title}</GuideLink>}
        next={page.next === null ? null : <GuideLink near={page.next}>{page.next.title} →</GuideLink>}
      />
    </DocPage>
  );
}

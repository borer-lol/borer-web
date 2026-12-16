// What this site and borer itself send anywhere, and what they do not.
import { createFileRoute } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { DocPage } from '../ui/page.tsx';

export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [
      { title: 'Privacy · borer' },
      { name: 'description', content: 'What the borer site and the borer CLI send over the network.' },
    ],
  }),
  component: Privacy,
});

const SECTIONS = [
  { id: 'site', text: 'This site' },
  { id: 'cli', text: 'borer itself' },
] as const;

function Section({
  id,
  title,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section id={id} className="mb-12 scroll-mt-20">
      <h2 className="border-line border-b pb-3 font-medium text-fg text-xl">{title}</h2>
      <div className="mt-6 space-y-4 text-soft leading-relaxed">{children}</div>
    </section>
  );
}

const Code = ({ children }: { readonly children: ReactNode }) => (
  <code className="font-mono text-[0.9em] text-fg">{children}</code>
);

function Privacy() {
  return (
    <DocPage title="Privacy" toc={SECTIONS}>
      <p className="mb-12 text-soft leading-relaxed">
        No analytics, no telemetry, no crash reporting: neither this site nor borer counts or follows you.
        This page lists every request either of them makes.
      </p>
      <Section id="site" title="This site">
        <p>
          Every page, font, script and image comes from this site itself. It loads no analytics, no trackers,
          no third-party scripts and no font CDN, and sets no cookies.
        </p>
        <p>
          The site’s own server logs only its own errors, never requests. The host it runs on keeps its usual
          access logs, and GitHub counts how often each release file is downloaded. Those are the only
          records.
        </p>
      </Section>
      <Section id="cli" title="borer itself">
        <p>
          borer reads binaries on your machine and sends none of them anywhere. It goes online in these cases
          only:
        </p>
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <span className="text-fg">The update check.</span> At most once a day, a borer command run from a
            shell asks <Code>https://github.com/borer-lol/borer/releases/latest</Code> where it leads, with
            the User-Agent <Code>borer/&lt;version&gt;</Code>, so GitHub sees your IP address, your version
            and the time. The MCP server never makes it. It is skipped when <Code>CI</Code> is set or stderr
            is not a terminal, and <Code>BORER_NO_UPDATE_CHECK=1</Code> turns it off.
          </li>
          <li>
            <span className="text-fg">
              <Code>fetch_pdb</Code>.
            </span>{' '}
            Only when asked, and a dry run unless told otherwise: it sends the PDB’s name, GUID and age to{' '}
            <Code>msdl.microsoft.com</Code>, or to the symbol server the caller names, to download the
            matching PDB.
          </li>
          <li>
            <span className="text-fg">
              <Code>borer update</Code>.
            </span>{' '}
            Downloads the latest release and its checksums from GitHub.
          </li>
          <li>
            <span className="text-fg">
              <Code>borer doctor</Code>.
            </span>{' '}
            Opens one connection to <Code>msdl.microsoft.com</Code> to say whether the symbol server is
            reachable, and sends nothing over it; <Code>borer doctor offline</Code> skips it.
          </li>
        </ul>
        <p>
          The installers download the release from GitHub, as <Code>borer update</Code> does.
        </p>
      </Section>
    </DocPage>
  );
}

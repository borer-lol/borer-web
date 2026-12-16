import { HEADLINE, SUMMARY } from '@borer/brand/copy';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  AppWindow,
  Bot,
  Cpu,
  Download,
  Droplets,
  FileLock,
  GitCompareArrows,
  Hash,
  Layers as LayersIcon,
  LockOpen,
  type LucideIcon,
  MessageCircleQuestionMark,
  PackageOpen,
  Play,
  Repeat,
  ScanSearch,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestionMark,
  Sigma,
  SquareTerminal,
  Telescope,
  Timer,
  Zap,
} from 'lucide-react';
import { getHome } from '../server/content.ts';
import { CodeMark } from '../ui/codemark.tsx';
import { Cell, Grid, Heading, Hub, Sheen, Steps } from '../ui/feature.tsx';
import { ProductIcon } from '../ui/icon.tsx';
import { InstallPicker } from '../ui/install.tsx';
import { Hostile, IsoDefs, Layers, Overlay, Tile, Way } from '../ui/iso.tsx';
import { cTint, Output, Panel } from '../ui/panel.tsx';
import { REPO } from '../ui/shell.tsx';

export const Route = createFileRoute('/')({
  loader: () => getHome(),
  component: Home,
});

type Home = Awaited<ReturnType<typeof getHome>>;
type Sample = Home['samples'][number];

/** An icon for each resource the deep-analysis cell names. */
const DEEP: Readonly<Record<Home['deep'][number]['name'], LucideIcon>> = {
  why: MessageCircleQuestionMark,
  taint: Droplets,
  emulate: Play,
  solve: Sigma,
  devirt: LockOpen,
  unpack: PackageOpen,
  diff: GitCompareArrows,
  grep: ScanSearch,
};

/** The three ways in: what each draws, its icon, title, sentence, drawing label and link. */
const WAYS = [
  [
    'app',
    AppWindow,
    'Desktop app',
    'The engine in a native window, built on Zed’s crates and driven from the keyboard.',
    'desktop app',
    <a key="app" href={`${REPO}/releases`} className="text-fg underline decoration-dim underline-offset-4">
      Download
    </a>,
  ],
  [
    'cli',
    SquareTerminal,
    'Command line',
    'borer and a command: the same answers in a terminal, for people and for scripts.',
    'command line',
    <Link
      key="cli"
      to="/docs/$slug"
      params={{ slug: 'quick-start' }}
      className="text-fg underline decoration-dim underline-offset-4"
    >
      Quick start
    </Link>,
  ],
  [
    'mcp',
    Bot,
    'MCP server',
    'borer with no arguments, registered with every MCP client it finds.',
    'MCP server',
    <Link
      key="mcp"
      to="/docs/$slug"
      params={{ slug: 'install' }}
      className="text-fg underline decoration-dim underline-offset-4"
    >
      Install
    </Link>,
  ],
] as const;

/** Seconds one cycle of the lit steps takes: three steps, 1.2 s each. */
const CYCLE = 3.6;

const call = (s: Sample | undefined): string =>
  s === undefined
    ? ''
    : `$ borer ${s.tool} ${Object.entries(s.args)
        .map(
          ([k, v]) =>
            `${k}=${typeof v === 'string' ? `"${k === 'path' ? v.replace(/^.*[\\/]/, '') : v}"` : String(v)}`,
        )
        .join(' ')}`;

const output = (s: Sample | undefined): string[] =>
  (s?.output.trimEnd().split('\n') ?? []).filter((l) => !l.startsWith('# evidence'));

/** A sample's output as single-spaced lines, without comment lines. */
const rows = (s: { readonly output: string } | undefined): string[] =>
  (s?.output.trimEnd().split('\n') ?? [])
    .filter((l) => !l.startsWith('#'))
    .map((l) => l.trim().replace(/\s+/g, ' '));

function Home() {
  const d = Route.useLoaderData();
  const sample = (id: string) => d.samples.find((s) => s.id === id);
  const { ready, whole } = d;
  const find = output(sample('find'));
  const more = find.find((l) => l.includes('more rows'));
  return (
    <div className="mx-auto max-w-[1120px] border-line border-x">
      <IsoDefs />
      <section className="grid items-center gap-12 px-6 pt-20 pb-24 sm:px-12 md:min-h-[min(760px,calc(100svh-3.5rem))] md:grid-cols-[1fr_auto] md:gap-10 md:py-28">
        <div className="min-w-0">
          <p className="mb-4 font-mono text-mute text-sm">Introducing borer</p>
          <h1 className="text-balance font-medium text-[42px] leading-[1.05] tracking-[-0.03em] sm:text-[46px] xl:text-[54px]">
            {HEADLINE}
          </h1>
          <p className="mt-6 max-w-[46ch] text-[17px] text-soft leading-relaxed">{SUMMARY}</p>
          <div className="mt-9">
            <InstallPicker plugin={d.plugin} id="copy-install" />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to="/docs/$slug"
              params={{ slug: 'install' }}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-fg px-5 font-medium text-bg text-sm hover:opacity-90"
            >
              <Download aria-hidden="true" size={15} strokeWidth={2} />
              Download a release
            </Link>
            <a
              href={`${REPO}/releases`}
              className="inline-flex h-11 items-center px-3 text-soft text-sm hover:text-fg"
            >
              Get the desktop app
            </a>
            <Link to="/docs" className="inline-flex h-11 items-center px-3 text-soft text-sm hover:text-fg">
              Read the docs
            </Link>
          </div>
        </div>
        {/* The mark, written in borer's own output, leaning toward the pointer. */}
        <div className="relative order-first flex items-center justify-center md:order-none md:pr-6">
          <div aria-hidden="true" className="hero-glow absolute size-[160%]" />
          <CodeMark
            codes={[
              d.pseudo.join('  '),
              find.filter((l) => !l.startsWith('#')).join('  '),
              rows(sample('summary')).join('  '),
              rows(sample('load')).join('  '),
            ]}
            className="relative size-44 sm:size-56 md:size-[360px]"
          />
        </div>
      </section>

      <Heading sub="borer is a reverse engineering tool written from the first line for the people and the AI agents who use it.">
        Why borer
      </Heading>
      <Grid>
        {ready.n === 0 ? null : (
          <Cell
            icon={Zap}
            title="Blazing fast"
            text={`Loads a binary and lists its functions in ${ready.time}, from a cold start. No project to import, no analysis to wait for. Median over ${String(ready.n)} binaries, measured with ${d.measured.build} on ${d.measured.date}.`}
            art={
              <Sheen>
                <Output lines={[call(sample('load')), ...output(sample('load')).slice(0, 10)]} />
              </Sheen>
            }
          />
        )}
        <Cell
          icon={ShieldCheck}
          title="Checked, not guessed"
          text="Every block of pseudo-C is replayed in an emulator and compared with the machine code. You see the score."
          art={
            <div className="flex size-full items-end justify-end pt-6 pl-8">
              <Panel className="w-full rounded-r-none rounded-b-none border-r-0 border-b-0">
                <pre className="overflow-hidden py-4 pr-6 pl-4 text-[12px] leading-[1.75]">
                  <span className="line block truncate pl-6 text-mute">{d.check}</span>
                  {d.pseudo.map((l, i) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: lines of one fixed answer
                      key={i}
                      className="line flex items-center gap-3.5"
                      style={{ animationDelay: `${String(0.25 + i * 0.09)}s` }}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 10 8"
                        className="tick h-2 w-2.5 shrink-0"
                        style={{ animationDelay: `${String(0.6 + i * 0.09)}s` }}
                      >
                        <path d="M1 4.2 3.8 7 9 1" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                      <span className="overflow-hidden text-ellipsis whitespace-pre text-soft">
                        {cTint(l)}
                      </span>
                    </span>
                  ))}
                </pre>
              </Panel>
            </div>
          }
        />
        <Cell
          icon={ScrollText}
          title="Short answers, on purpose"
          text="Every list is filtered and paged on the server: a screen for a person, few tokens for an agent. Ask again with since= and get only what changed."
          art={
            <div className="flex size-full items-end pt-6 pr-8">
              <Output
                className="max-w-none rounded-l-none rounded-b-none border-b-0 border-l-0"
                lines={[call(sample('find')), ...find.filter((l) => l !== more)]}
                foot={
                  <>
                    {[0.62, 0.48].map((w) => (
                      <span key={w} className="line flex h-[21px] items-center" aria-hidden="true">
                        <span
                          className="h-[5px] rounded-full bg-fg/[0.08]"
                          style={{ width: `${String(w * 100)}%` }}
                        />
                      </span>
                    ))}
                    <span className="line block truncate text-fg">{more}</span>
                  </>
                }
              />
            </div>
          }
        />
        {whole.n === 0 ? null : (
          <Cell
            icon={Timer}
            title="Every function, from cold"
            text={`Decompiles all of a binary from a cold start in ${whole.time}, every block checked, on every core. Median over ${String(whole.n)} binaries, measured with ${d.measured.build} on ${d.measured.date}.`}
            art={
              <Sheen>
                <Output lines={[call(sample('decompile')), ...output(sample('decompile')).slice(0, 10)]} />
              </Sheen>
            }
          />
        )}
      </Grid>

      <Heading sub="No Java, no Python bridge, no host program. One Rust engine that reads the file itself, behind the desktop app, the CLI and the MCP server alike.">
        Pure Rust, nothing in between
      </Heading>
      <div className="border-line border-t">
        <Hub
          left={d.clients}
          center={
            <div className="w-[240px]">
              <Tile />
            </div>
          }
          right={d.formats}
          captions={['MCP clients', 'Binaries']}
          notes={[`and ${String(d.moreClients)} more`, d.arches.join(' · ')]}
        />
        <p className="px-6 pb-16 text-center text-[13px] text-mute">
          Every architecture disassembles and decompiles. The check line covers all but RISC-V, the emulation
          tools run on x86, x86-64 and arm64, and solving, unpacking and taint on x86 and x86-64.
        </p>
      </div>
      <Grid>
        <Cell
          icon={LayersIcon}
          title="Its own engine"
          text="Loader, lifter, emulator and decompiler, written from scratch. Nothing borrowed, no other tool underneath."
          art={
            <div className="flex w-full flex-col items-center gap-4 px-6 pb-10">
              <div className="w-full max-w-[420px]">
                <Layers period={CYCLE} />
              </div>
              <Steps items={['bytes', 'instructions', 'pseudo-C']} />
            </div>
          }
        />
        <Cell
          icon={ShieldAlert}
          title="Safe on any input"
          text="Bounds-checked reads, capped scans, fuel-limited walks. A broken file gets an error, never a crash. Same input, same answer."
          art={
            <div className="w-full max-w-[400px] px-6 pb-10">
              <Hostile />
            </div>
          }
        />
        <Cell
          icon={FileLock}
          title="Never touches the binary"
          text="Renames and comments start as dry runs and live in a separate project file."
          art={
            <div className="flex w-full flex-col items-center gap-4 px-6 pb-10">
              <div className="w-full max-w-[420px]">
                <Overlay period={CYCLE} />
              </div>
              <Steps items={['set_name', 'dry_run=false', 'save_project']} />
            </div>
          }
        />
        <Cell
          icon={Telescope}
          title="Deep analysis, one query"
          text={`Taint, emulation, solving, devirtualization and unpacking are ${String(d.resources)} borer:// resources. Ask by URI, get one paged answer.`}
          art={
            <div className="w-full self-start px-7 pb-9 sm:px-9">
              <ul className="border-line border-y">
                {d.deep.map((r) => {
                  const Line = DEEP[r.name];
                  return (
                    <li key={r.name} className="border-line border-t first:border-t-0">
                      <Link
                        to="/docs/resources"
                        className="group grid grid-cols-[16px_112px_minmax(0,1fr)] items-center gap-3 py-2.5"
                      >
                        <Line
                          aria-hidden="true"
                          size={14}
                          strokeWidth={1.6}
                          className="text-mute transition-colors group-hover:text-fg"
                        />
                        <span className="font-mono text-[12.5px] text-soft transition-colors group-hover:text-fg">
                          {r.name}
                        </span>
                        <span className="truncate text-[13px] text-mute">{r.text}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link
                to="/docs/resources"
                className="mt-4 inline-block font-mono text-[12px] text-mute hover:text-fg"
              >
                all {d.resources} borer:// resources →
              </Link>
            </div>
          }
        />
      </Grid>

      <Heading sub="It says what it knows, what it does not, and where each answer came from.">
        Answers you can check
      </Heading>
      <Grid>
        <Cell
          icon={ShieldQuestionMark}
          title="It says what it could not prove"
          text="Each function’s header says what its check covered and what it did not, and code it cannot model stays as /* asm */ instead of a guess."
        />
        <Cell
          icon={Cpu}
          title="Code runs in its own emulator"
          text="Emulation, unpacking and certify run the binary’s code on borer’s own model of the machine, not on yours."
        />
        <Cell
          icon={Repeat}
          title="Same question, same bytes"
          text="Ask the same question about the same binary and get the same bytes back, on one core or on all of them."
        />
        <Cell
          icon={Hash}
          title="Every answer names its evidence"
          text="Each answer ends with an id, so you or your agent can cite it and read the answer back by that id."
        />
      </Grid>

      <Heading sub="A desktop app, a command line and an MCP server over the same engine, with the same answers.">
        One engine, three ways in
      </Heading>
      <div className="grid border-line border-t md:grid-cols-3 [&>*:nth-child(n+2)]:border-t md:[&>*:nth-child(n+2)]:border-t-0 md:[&>*:nth-child(n+2)]:border-l [&>*]:border-line">
        {WAYS.map(([kind, icon, title, text, label, link]) => (
          <Cell
            key={kind}
            icon={icon}
            title={title}
            text={
              <>
                {text}
                <span className="mt-2 block">{link}</span>
              </>
            }
            art={
              <div className="w-full max-w-[420px] px-6 pb-10">
                <Way kind={kind} label={label} />
              </div>
            }
          />
        ))}
      </div>

      <section className="flex flex-col items-center border-line border-t px-6 py-28 text-center">
        <h2 className="max-w-[18ch] font-medium text-[40px] leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
          A reverse engineer for you and your agent.
        </h2>
        <p className="mt-6 max-w-[48ch] text-[17px] text-soft leading-relaxed">
          No Java, no project to set up. Open the desktop app, script the CLI, or let the MCP server register
          itself with every client it finds.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/docs/$slug"
            params={{ slug: 'install' }}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-fg px-5 font-medium text-bg text-sm hover:opacity-90"
          >
            <Download aria-hidden="true" size={15} strokeWidth={2} />
            Get borer
          </Link>
          <a
            href={`${REPO}/releases`}
            className="inline-flex h-11 items-center rounded-md border border-fg/15 px-5 text-soft text-sm transition-colors hover:border-fg/40 hover:text-fg"
          >
            Desktop app
          </a>
          <Link
            to="/docs"
            className="inline-flex h-11 items-center rounded-md border border-fg/15 px-5 text-soft text-sm transition-colors hover:border-fg/40 hover:text-fg"
          >
            Read the docs
          </Link>
        </div>
        <ul className="mt-14 flex flex-wrap items-center justify-center gap-x-7 gap-y-4 text-mute">
          {d.clients.map((name) => (
            <li key={name} className="flex items-center gap-2 text-[13px] transition-colors hover:text-soft">
              <ProductIcon name={name} size={16} />
              {name}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

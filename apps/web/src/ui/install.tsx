// The install picker: one short command per way in, with a copy button. The
// installers are served by this site at /install and /install.ps1. It opens
// on the tab for the visitor's system.
import { Check, Copy } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { ProductIcon } from './icon.tsx';

interface Way {
  readonly key: 'unix' | 'windows' | 'claude';
  /** The platforms the tab covers, each shown as its mark and name. */
  readonly parts: readonly string[];
  readonly lines: readonly string[];
}

/** Syntax colors for a shell line, in the GitHub dark palette. */
const SYNTAX = {
  command: 'text-[#d2a8ff]',
  flag: 'text-[#79c0ff]',
  string: 'text-[#a5d6ff]',
  operator: 'text-[#ff7b72]',
  plain: 'text-fg',
} as const;

/** What a word of a command line is: the command, a flag, an operator, a path or URL, or plain. */
function kind(word: string, first: boolean): keyof typeof SYNTAX {
  if (word === '|' || word === '&&' || word === ';') return 'operator';
  if (first) return 'command';
  if (word.startsWith('-')) return 'flag';
  if (/[/:.@]/.test(word)) return 'string';
  return 'plain';
}

/** A command line as highlighted spans, the spaces kept as they are. */
function paint(line: string) {
  let first = true;
  return line.split(/(\s+)/).map((w, i) => {
    if (w.trim() === '') return w;
    const k = kind(w, first);
    first = k === 'operator';
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: words of one fixed line
      <span key={i} className={SYNTAX[k]}>
        {w}
      </span>
    );
  });
}

/** Each mark's own color, shown while its tab is selected. */
const HUE: Readonly<Record<string, string>> = {
  macOS: '#e5e7eb',
  Linux: '#fcc624',
  Windows: '#4cc2ff',
  'Claude Code': '#d97757',
};

/** The tab for this visitor: Windows, else macOS and Linux. */
const guess = (): Way['key'] => (/windows/i.test(navigator.userAgent) ? 'windows' : 'unix');

export function InstallPicker({ plugin, id }: { readonly plugin: readonly string[]; readonly id?: string }) {
  const origin = import.meta.env.SITE_URL;
  const ways: readonly Way[] = [
    {
      key: 'unix',
      parts: ['macOS', 'Linux'],
      lines: [`curl -fsSL ${origin}/install | sh`],
    },
    {
      key: 'windows',
      parts: ['Windows'],
      lines: [`irm ${origin}/install.ps1 | iex`],
    },
    ...(plugin.length > 0
      ? [
          {
            key: 'claude' as const,
            parts: ['Claude Code'],
            lines: plugin,
          },
        ]
      : []),
  ];
  const [key, setKey] = useState<Way['key']>('unix');
  const [copied, setCopied] = useState(false);
  useEffect(() => setKey(guess()), []);
  const way = ways.find((w) => w.key === key) ?? ways[0];
  if (way === undefined) return null;
  return (
    <div className="w-full max-w-[560px] rounded-2xl border border-fg/12 bg-fg/[0.02]">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-fg/10 border-b px-1.5 py-1.5">
        <p className="pl-2 text-[13px] text-soft">Install CLI &amp; MCP</p>
        <fieldset className="flex items-center" aria-label="Installation method">
          {ways.map((w) => (
            <button
              key={w.key}
              type="button"
              aria-pressed={w.key === key}
              onClick={() => {
                setKey(w.key);
                setCopied(false);
              }}
              className={`flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-1.5 text-xs transition-colors min-[370px]:px-2 ${w.key === key ? 'bg-fg/[0.08] text-fg' : 'text-soft hover:text-fg'}`}
            >
              {w.parts.map((n, i) => (
                <Fragment key={n}>
                  {i > 0 ? <span aria-hidden>/</span> : null}
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      className="hidden transition-colors lg:inline"
                      style={w.key === key ? { color: HUE[n] } : undefined}
                    >
                      <ProductIcon name={n} size={13} />
                    </span>
                    {n}
                  </span>
                </Fragment>
              ))}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="flex items-center gap-1 py-2 pr-2 pl-4">
        <pre className="min-w-0 flex-1 overflow-x-auto py-1 text-left font-mono text-[12.5px] leading-[1.75] [scrollbar-width:thin]">
          {way.lines.map((l) => (
            <span key={l} className="block whitespace-pre-wrap [overflow-wrap:anywhere]">
              <span className="select-none text-soft">
                {way.key === 'claude' ? '> ' : way.key === 'windows' ? 'PS> ' : '$ '}
              </span>
              {paint(l)}
            </span>
          ))}
        </pre>
        <button
          type="button"
          id={id}
          onClick={() => {
            void navigator.clipboard.writeText(way.lines.join('\n')).then(
              () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              },
              () => undefined,
            );
          }}
          aria-label={copied ? 'Copied' : 'Copy the install command'}
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-soft transition-colors hover:bg-fg/[0.06] hover:text-fg"
        >
          {copied ? <Check size={15} strokeWidth={2} /> : <Copy size={15} strokeWidth={1.8} />}
        </button>
      </div>
    </div>
  );
}

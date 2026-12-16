// Plain code panels for borer's output on the home page: a dark rounded frame
// with no window chrome, lines that print in when their cell scrolls into view,
// and the page's grays. The frame's look is `.panel` in styles.css.
import type { ReactNode } from 'react';

/** A dark rounded frame around code. */
export function Panel({
  className = '',
  children,
}: {
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return <div className={`panel term ${className}`}>{children}</div>;
}

/**
 * One line of borer output in the page's grays: the call and the names bright,
 * keys and notes dim, values in between.
 */
function tint(line: string): ReactNode {
  const call = /^\$ (\S+) (\S+)(.*)$/.exec(line);
  if (call !== null)
    return (
      <>
        <span className="text-mute">$ </span>
        <span className="text-fg">
          {call[1]} {call[2]}
        </span>
        {(call[3] ?? '').split(/(\s\w+=)/).map((part, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: parts of one fixed line
          <span key={i} className={i % 2 === 1 ? 'text-mute' : 'text-soft'}>
            {part}
          </span>
        ))}
      </>
    );
  if (/^\s*(#|\/\/)/.test(line) || /\bfile_off\b/.test(line))
    return <span className="text-mute">{line}</span>;
  const key = /^([a-z][\w ()]*:)(\s*)(.*)$/i.exec(line);
  if (key !== null && !line.startsWith('0x'))
    return (
      <>
        <span className="text-mute">{key[1]}</span>
        {key[2]}
        <span className="text-soft">{key[3]}</span>
      </>
    );
  const addr = /^(0x[0-9a-f]+)(\s+)(\S+)(.*)$/.exec(line);
  if (addr !== null)
    return (
      <>
        <span className="text-mute">{addr[1]}</span>
        {addr[2]}
        <span className="text-fg">{addr[3]}</span>
        <span className="text-soft">{addr[4]}</span>
      </>
    );
  return <span className="text-soft">{line}</span>;
}

/** Calls and control words in pseudo-C: the parts the eye follows, set bright. */
const C_BRIGHT =
  /(\b(?:if|else|while|for|do|switch|case|return|break|continue|goto)\b|\b[A-Za-z_]\w*(?=\())/g;

/** One line of pseudo-C in the page's grays: calls and control words bright, the rest soft. */
export function cTint(line: string): ReactNode {
  return line.split(C_BRIGHT).map((part, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one fixed line
      <span key={i} className="text-fg">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** borer's output in a panel, printing in line by line when its cell scrolls in. */
export function Output({
  lines,
  foot,
  className = '',
}: {
  readonly lines: readonly string[];
  readonly foot?: ReactNode;
  readonly className?: string;
}) {
  return (
    <Panel className={`w-full max-w-[500px] ${className}`}>
      <pre className="overflow-hidden px-5 py-4 text-[12px] leading-[1.7]">
        {lines.map((l, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: lines of one fixed answer
            key={i}
            className="line block overflow-hidden text-ellipsis whitespace-pre"
            style={{ animationDelay: `${String(0.15 + i * 0.06)}s` }}
          >
            {l === '' ? ' ' : tint(l)}
          </span>
        ))}
        {foot}
      </pre>
    </Panel>
  );
}

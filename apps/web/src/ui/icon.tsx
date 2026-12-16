// Icons in one gray voice: lucide's line set for ideas, product marks for the
// tools borer works with (simple-icons, and ui/marks.ts for the ones it lacks).
// All draw in the current text color.
import { AppWindow, Cpu, Grid2x2, type LucideIcon, SquareTerminal } from 'lucide-react';
import {
  type SimpleIcon,
  siApple,
  siClaude,
  siCursor,
  siLinux,
  siModelcontextprotocol,
  siWindsurf,
  siZedindustries,
} from 'simple-icons';
import { claudeCode, geminiCli, type Mark, openai, vscode, windows } from './marks.ts';

/** A product's own mark, or a line icon for a format or an architecture. */
const PRODUCTS: Readonly<Record<string, SimpleIcon | Mark | LucideIcon>> = {
  desktop: AppWindow,
  cli: SquareTerminal,
  mcp: siModelcontextprotocol,
  'Claude Code': claudeCode,
  'Claude Desktop': siClaude,
  Cursor: siCursor,
  Windsurf: siWindsurf,
  'VS Code': vscode,
  'Gemini CLI': geminiCli,
  'Codex CLI': openai,
  Zed: siZedindustries,
  PE: Grid2x2,
  ELF: siLinux,
  'Mach-O': siApple,
  macOS: siApple,
  Linux: siLinux,
  Windows: windows,
  x86: Cpu,
  'x86-64': Cpu,
  arm64: Cpu,
};

/** The icon for an MCP client, binary format or architecture by its README name; none if unknown. */
export function ProductIcon({ name, size = 14 }: { readonly name: string; readonly size?: number }) {
  const icon = PRODUCTS[name];
  if (icon === undefined) return null;
  if ('path' in icon)
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
        <path d={icon.path} />
      </svg>
    );
  if ('paths' in icon) return <MarkIcon mark={icon} size={size} />;
  const Line = icon;
  return <Line aria-hidden="true" size={size} strokeWidth={1.6} />;
}

/** A mark from ui/marks.ts, drawn in the current color. */
function MarkIcon({ mark, size }: { readonly mark: Mark; readonly size: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={mark.viewBox}
      width={size}
      height={size}
      fill="currentColor"
      fillRule={mark.evenodd ? 'evenodd' : undefined}
      clipRule={mark.evenodd ? 'evenodd' : undefined}
    >
      {mark.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** A line icon set before a feature's title, bare, in the title's muted gray. */
export function TitleIcon({ icon: Line }: { readonly icon: LucideIcon }) {
  return <Line aria-hidden="true" size={18} strokeWidth={1.6} className="shrink-0 text-mute" />;
}

// The brand's colors and type, the one place they are written down. The site
// reads them through the generated theme.css; the renders import them directly.

export type Theme = 'dark' | 'light';

/** A palette: every surface and text color one theme uses. */
export interface Palette {
  /** Page background. */
  readonly bg: string;
  /** Raised surface: code blocks, the active nav item. */
  readonly raised: string;
  /** Hairlines and rails. */
  readonly line: string;
  /** Primary text. */
  readonly fg: string;
  /** Secondary text. */
  readonly soft: string;
  /** Tertiary text, labels, addresses. */
  readonly mute: string;
  /** Filled but quiet shapes: unchecked cells, wires. */
  readonly dim: string;
  /** The light that falls from the top left. */
  readonly lit: string;
}

export const palette: Readonly<Record<Theme, Palette>> = {
  dark: {
    bg: '#0B0C0E',
    raised: '#121316',
    line: '#202227',
    fg: '#EEEDE8',
    soft: '#A7A8AE',
    mute: '#686A72',
    dim: '#34363C',
    lit: '#23252B',
  },
  light: {
    bg: '#F1F0EB',
    raised: '#E9E8E2',
    line: '#D6D5CF',
    fg: '#0B0C0E',
    soft: '#4F5056',
    mute: '#8C8D93',
    dim: '#C9C8C2',
    lit: '#FFFFFF',
  },
};

/** The mark's metal fade, three stops from the top left to the bottom right. */
export const metal: Readonly<Record<Theme, readonly [string, string, string]>> = {
  dark: ['#FFFFFF', '#FFFFFF', '#7E8087'],
  light: ['#08090B', '#08090B', '#76787F'],
};

/** Font families as CSS names. The files come from @fontsource. */
export const fonts = {
  sans: 'IBM Plex Sans',
  mono: 'IBM Plex Mono',
} as const;

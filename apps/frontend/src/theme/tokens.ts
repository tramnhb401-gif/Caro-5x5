export type NeonColorId =
  | 'cyan'
  | 'pink'
  | 'purple'
  | 'mint'
  | 'yellow'
  | 'rgb';

export interface NeonPreset {
  id: NeonColorId;
  label: string;
  swatch: string;
  hex: number;
}

export const NEON_PRESETS: readonly NeonPreset[] = [
  { id: 'cyan', label: 'Cyan', swatch: '#00e5ff', hex: 0x00e5ff },
  { id: 'pink', label: 'Hồng', swatch: '#ff3ea5', hex: 0xff3ea5 },
  { id: 'purple', label: 'Tím', swatch: '#a855f7', hex: 0xa855f7 },
  { id: 'mint', label: 'Mint', swatch: '#00f5a0', hex: 0x00f5a0 },
  { id: 'yellow', label: 'Vàng', swatch: '#ffe100', hex: 0xffe100 },
  { id: 'rgb', label: 'RGB', swatch: '#f472b6', hex: 0x00e5ff },
];

export const themeTokens = {
  light: {
    bg: '#ffffff',
    card: '#ffffff',
    text: '#0f172a',
    muted: '#64748b',
    boardBase: 0xffffff,
    boardFrame: 0xffffff, // Vỏ bàn phím trắng tinh tươm
    keycapIdle: 0xffffff, // Phím chưa bấm: trắng tinh
    keycapX: 0xffd6e0, // Phím X: hồng pastel
    keycapO: 0xcce7ff, // Phím O: xanh trời pastel
    keycapWin: 0xbbf7d0, // 5 phím thắng: xanh mint pastel
    pieceX: 0xe11d48,
    pieceO: 0x2563eb,
    lastMove: 0xfde047,
    winGlow: 0x10b981,
  },
  dark: {
    bg: '#0f172a',
    card: '#1e293b',
    text: '#f8fafc',
    muted: '#94a3b8',
    boardBase: 0x1e293b,
    boardFrame: 0x334155,
    keycapIdle: 0x334155,
    keycapX: 0x881337,
    keycapO: 0x1e3a8a,
    keycapWin: 0x065f46,
    pieceX: 0xfb7185,
    pieceO: 0x60a5fa,
    lastMove: 0xfde047,
    winGlow: 0x34d399,
  },
} as const;

export type ThemeMode = keyof typeof themeTokens;
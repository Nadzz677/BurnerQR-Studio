import { encode } from 'uqr';

export type QrMode = 'wifi' | 'link' | 'vcard';
export type WifiSecurity = 'WPA2/WPA3' | 'WEP' | 'None';
export type EccLevel = 'L' | 'M' | 'Q' | 'H';
export type QrStyle = 'square' | 'rounded' | 'pixel' | 'diamond' | 'bars' | 'leaf';
export type CardTheme =
  | 'bench-paper'
  | 'obsidian'
  | 'hospitality'
  | 'blueprint'
  | 'forest'
  | 'cobalt'
  | 'terracotta'
  | 'mint-lab'
  | 'ochre'
  | 'slate';
export type CardFormat = 'Standard Card' | 'Lock-Screen 9:16' | 'Print Cutout';
export type CardDecor = 'decorated' | 'minimal';
export type AutoWipeTimer = 'Never' | '1 Hour' | '24 Hours' | 'Single Scan' | 'Custom';
export type CustomTimerUnit = 'minutes' | 'hours' | 'days';

export interface WifiData {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
  guestNote?: string;
}

export interface LinkData {
  title: string;
  payload: string;
}

export interface VcardData {
  name: string;
  org: string;
  phone: string;
  email: string;
}

export interface EditorState {
  mode: QrMode;
  wifi: WifiData;
  link: LinkData;
  vcard: VcardData;
  surfaceTheme: CardTheme;
  qrStyle: QrStyle;
  cardFormat: CardFormat;
  cardDecor: CardDecor;
  ecc: EccLevel;
  showPasswordOnCard: boolean;
  timer: AutoWipeTimer;
  customTimerValue: number;
  customTimerUnit: CustomTimerUnit;
}

export interface QrMatrixResult {
  version: number;
  size: number;
  data: boolean[][];
  byteLength: number;
}

export interface ContrastResult {
  ratio: number;
  formatted: string;
  scannable: boolean;
}

export const ECC_RECOVERY_MAP: Record<EccLevel, string> = {
  L: '7% RECOVERY',
  M: '15% RECOVERY',
  Q: '25% RECOVERY',
  H: '30% RECOVERY',
};

/**
 * Escapes special characters in Wi-Fi QR fields per ZXing specification:
 * backslash, semicolon, comma, colon, and double quote.
 */
export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiPayload(data: WifiData): string {
  const type =
    data.security === 'None' ? 'nopass' : data.security === 'WEP' ? 'WEP' : 'WPA';
  const ssid = escapeWifiField(data.ssid.trim() || 'UNTITLED_NET');
  const password = data.security === 'None' ? '' : escapeWifiField(data.password);
  const hidden = data.hidden ? 'true' : 'false';
  return `WIFI:T:${type};S:${ssid};P:${password};H:${hidden};;`;
}

export function buildLinkPayload(data: LinkData): string {
  const trimmed = data.payload.trim();
  return trimmed.length > 0 ? trimmed : 'https://burnerqr.local';
}

export function escapeVcardField(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildVcardPayload(data: VcardData): string {
  const name = data.name.trim() || 'Unnamed Contact';
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeVcardField(name)}`];

  if (data.org.trim()) {
    lines.push(`ORG:${escapeVcardField(data.org.trim())}`);
  }
  if (data.phone.trim()) {
    lines.push(`TEL;TYPE=CELL:${data.phone.trim()}`);
  }
  if (data.email.trim()) {
    lines.push(`EMAIL:${data.email.trim()}`);
  }

  lines.push('END:VCARD');
  return lines.join('\n');
}

export function buildPayload(state: EditorState): string {
  if (state.mode === 'wifi') {
    return buildWifiPayload(state.wifi);
  }
  if (state.mode === 'link') {
    return buildLinkPayload(state.link);
  }
  return buildVcardPayload(state.vcard);
}

export function generateQrMatrix(payload: string, ecc: EccLevel): QrMatrixResult {
  const safePayload = payload.length > 0 ? payload : ' ';
  const result = encode(safePayload, { ecc, border: 0 });
  const byteLength = new TextEncoder().encode(payload).length;

  return {
    version: result.version,
    size: result.size,
    data: result.data,
    byteLength,
  };
}

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexColor(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function calculateContrastRatio(fgHex: string, bgHex: string): ContrastResult {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = (lighter + 0.05) / (darker + 0.05);

  return {
    ratio,
    formatted: `${ratio.toFixed(1)}:1`,
    scannable: ratio >= 4.5,
  };
}

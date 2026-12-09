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
  overflow?: boolean;
  effectiveEcc?: EccLevel;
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

const PW_LOWER = 'abcdefghijklmnopqrstuvwxyz';
const PW_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PW_DIGITS = '0123456789';
const PW_SYMBOLS = '!@#$%^&*-_=+?';
const PW_ALL = `${PW_LOWER}${PW_UPPER}${PW_DIGITS}${PW_SYMBOLS}`;

function randomIndex(max: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

/**
 * Generates a cryptographically random password of exactly `length` characters (default 20)
 * combining uppercase/lowercase letters, numbers, and symbols.
 */
export function generateStrongPassword(length = 20): string {
  const safeLen = Math.max(8, Math.min(64, Math.floor(length)));
  const chars: string[] = [
    PW_LOWER[randomIndex(PW_LOWER.length)],
    PW_UPPER[randomIndex(PW_UPPER.length)],
    PW_DIGITS[randomIndex(PW_DIGITS.length)],
    PW_SYMBOLS[randomIndex(PW_SYMBOLS.length)],
  ];

  while (chars.length < safeLen) {
    chars.push(PW_ALL[randomIndex(PW_ALL.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '');
}

/**
 * Escapes special characters in Wi-Fi QR fields per ZXing specification:
 * backslash, semicolon, comma, colon, and double quote.
 */
export function escapeWifiField(value: string): string {
  return stripControlChars(value).replace(/([\\;,:"])/g, '\\$1');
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
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function sanitizeVcardSingleLine(value: string): string {
  return stripControlChars(value).trim();
}

export function buildVcardPayload(data: VcardData): string {
  const name = data.name.trim() || 'Unnamed Contact';
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeVcardField(name)}`];

  if (data.org.trim()) {
    lines.push(`ORG:${escapeVcardField(data.org.trim())}`);
  }
  const phone = sanitizeVcardSingleLine(data.phone);
  if (phone) {
    lines.push(`TEL;TYPE=CELL:${phone}`);
  }
  const email = sanitizeVcardSingleLine(data.email);
  if (email) {
    lines.push(`EMAIL:${email}`);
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
  const byteLength = new TextEncoder().encode(payload).length;

  try {
    const result = encode(safePayload, { ecc, border: 0 });
    return {
      version: result.version,
      size: result.size,
      data: result.data,
      byteLength,
      overflow: false,
      effectiveEcc: ecc,
    };
  } catch {
    // Fallback 1: step down to ECC-L if payload fits at lower recovery level
    if (ecc !== 'L') {
      try {
        const fallbackL = encode(safePayload, { ecc: 'L', border: 0 });
        return {
          version: fallbackL.version,
          size: fallbackL.size,
          data: fallbackL.data,
          byteLength,
          overflow: false,
          effectiveEcc: 'L',
        };
      } catch {
        // Proceed to safe truncation
      }
    }

    // Fallback 2: truncate cleanly to stay within QR Version 40 capacity
    const truncated = safePayload.slice(0, 1200);
    const result = encode(truncated, { ecc: 'L', border: 0 });
    return {
      version: result.version,
      size: result.size,
      data: result.data,
      byteLength,
      overflow: true,
      effectiveEcc: 'L',
    };
  }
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

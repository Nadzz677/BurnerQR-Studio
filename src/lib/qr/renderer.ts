import type {
  CardTheme,
  EditorState,
  QrMatrixResult,
  QrStyle,
} from './encoder';

export interface CardThemeSpec {
  id: CardTheme;
  label: string;
  bg: string;
  fg: string;
  muted: string;
  border: string;
  qrBorder: string;
  divider: string;
  statusLabel: string;
}

export const CARD_THEMES: Record<CardTheme, CardThemeSpec> = {
  'bench-paper': {
    id: 'bench-paper',
    label: 'Bench Paper',
    bg: '#F6F5F2',
    fg: '#1C1B18',
    muted: '#635F57',
    border: '#C8C3B8',
    qrBorder: '#D6D2C9',
    divider: 'rgba(99, 95, 87, 0.28)',
    statusLabel: 'Verified Scannable • High Contrast',
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian',
    bg: '#141518',
    fg: '#F4F4F2',
    muted: '#A3A39E',
    border: '#44413A',
    qrBorder: 'rgba(163, 163, 158, 0.3)',
    divider: 'rgba(244, 244, 242, 0.2)',
    statusLabel: 'Verified Scannable • Obsidian Contrast',
  },
  hospitality: {
    id: 'hospitality',
    label: 'Hospitality',
    bg: '#FAF6EE',
    fg: '#2B2118',
    muted: '#6B5C4D',
    border: '#C8C3B8',
    qrBorder: '#D6D2C9',
    divider: 'rgba(43, 33, 24, 0.22)',
    statusLabel: 'Verified Scannable • Hospitality Contrast',
  },
  blueprint: {
    id: 'blueprint',
    label: 'Blueprint',
    bg: '#162436',
    fg: '#EFF4FA',
    muted: '#A7BACF',
    border: '#324863',
    qrBorder: 'rgba(239, 244, 250, 0.25)',
    divider: 'rgba(239, 244, 250, 0.22)',
    statusLabel: 'Verified Scannable • Blueprint Contrast',
  },
};

export function renderQrModulesSvg(
  matrix: boolean[][],
  style: QrStyle,
  fg: string
): string {
  const parts: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r];
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue;
      if (style === 'pixel') {
        parts.push(
          `<circle cx="${(c + 0.5).toFixed(2)}" cy="${(r + 0.5).toFixed(2)}" r="0.42" fill="${fg}"/>`
        );
      } else if (style === 'rounded') {
        parts.push(
          `<rect x="${(c + 0.04).toFixed(2)}" y="${(r + 0.04).toFixed(2)}" width="0.92" height="0.92" rx="0.28" fill="${fg}"/>`
        );
      } else {
        parts.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="${fg}"/>`);
      }
    }
  }
  return parts.join('');
}

export function buildStandaloneQrSvg(
  matrix: boolean[][],
  style: QrStyle,
  themeId: CardTheme
): string {
  const size = matrix.length;
  const theme = CARD_THEMES[themeId];
  const modules = renderQrModulesSvg(matrix, style, theme.fg);
  const shapeAttr = style === 'square' ? ' shape-rendering="crispEdges"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"${shapeAttr}><rect width="${size}" height="${size}" fill="${theme.bg}"/>${modules}</svg>`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 3))}...`;
}

export interface CardMetadata {
  kicker: string;
  badge: string;
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  helperCopy: string;
}

export function getCardMetadata(state: EditorState): CardMetadata {
  if (state.mode === 'wifi') {
    const pw = state.wifi.password;
    const secondaryValue =
      state.wifi.security === 'None'
        ? 'NO PASSWORD REQUIRED'
        : state.showPasswordOnCard
          ? pw || '(EMPTY)'
          : '•'.repeat(Math.max(8, pw.length));

    const customNote = state.wifi.guestNote?.trim();
    return {
      kicker: 'WI-FI ACCESS',
      badge: `${state.wifi.security}${state.wifi.hidden ? ' • HIDDEN' : ''}`,
      primaryLabel: 'NETWORK SSID',
      primaryValue: state.wifi.ssid.trim() || 'UNTITLED_NET',
      secondaryLabel: 'PASSPHRASE',
      secondaryValue,
      helperCopy: customNote
        ? customNote
        : 'Point your phone camera at the code to join automatically',
    };
  }

  if (state.mode === 'link') {
    return {
      kicker: 'BURNER LINK',
      badge: 'OFFLINE PAYLOAD',
      primaryLabel: 'IDENTIFIER',
      primaryValue: state.link.title.trim() || 'TEMP_DROP',
      secondaryLabel: 'DESTINATION',
      secondaryValue: state.link.payload.trim() || 'https://burnerqr.local',
      helperCopy: 'Scan with your camera to open link privately',
    };
  }

  const org = state.vcard.org.trim();
  const phone = state.vcard.phone.trim();
  const secondary = [org, phone].filter(Boolean).join(' • ') || state.vcard.email.trim() || 'CONTACT';

  return {
    kicker: 'VCARD CONTACT',
    badge: 'VCARD 3.0',
    primaryLabel: 'CONTACT NAME',
    primaryValue: state.vcard.name.trim() || 'Unnamed Contact',
    secondaryLabel: org ? 'ORGANIZATION' : 'DETAILS',
    secondaryValue: secondary,
    helperCopy: 'Scan with your camera to save contact card',
  };
}

export function buildCardSvg(
  state: EditorState,
  matrix: QrMatrixResult
): { svg: string; width: number; height: number } {
  const theme = CARD_THEMES[state.surfaceTheme];
  const meta = getCardMetadata(state);
  const modulesSvg = renderQrModulesSvg(matrix.data, state.qrStyle, theme.fg);

  const isWallpaper = state.cardFormat === 'Lock-Screen 9:16';
  const isCutout = state.cardFormat === 'Print Cutout';

  const width = isWallpaper ? 360 : isCutout ? 440 : 400;
  const height = isWallpaper ? 640 : isCutout ? 540 : 500;
  const cardPad = isCutout ? 28 : 0;
  const cardX = cardPad;
  const cardY = cardPad;
  const cardW = width - cardPad * 2;
  const cardH = height - cardPad * 2;
  const topOffset = isWallpaper ? 156 : 0;

  const innerX = cardX + 24;
  const innerW = cardW - 48;
  const headerY = cardY + topOffset + 24;
  const qrBoxSize = isWallpaper ? 216 : 210;
  const qrX = cardX + (cardW - qrBoxSize) / 2;
  const qrY = headerY + 34;
  const qrPad = 14;
  const qrInner = qrBoxSize - qrPad * 2;
  const footerY = qrY + qrBoxSize + 24;

  const cropMarks = isCutout
    ? `
      <g stroke="${theme.muted}" stroke-width="1" opacity="0.85">
        <line x1="8" y1="${cardY}" x2="22" y2="${cardY}"/>
        <line x1="${cardX}" y1="8" x2="${cardX}" y2="22"/>
        <line x1="${width - 22}" y1="${cardY}" x2="${width - 8}" y2="${cardY}"/>
        <line x1="${cardX + cardW}" y1="8" x2="${cardX + cardW}" y2="22"/>
        <line x1="8" y1="${cardY + cardH}" x2="22" y2="${cardY + cardH}"/>
        <line x1="${cardX}" y1="${height - 22}" x2="${cardX}" y2="${height - 8}"/>
        <line x1="${width - 22}" y1="${cardY + cardH}" x2="${width - 8}" y2="${cardY + cardH}"/>
        <line x1="${cardX + cardW}" y1="${height - 22}" x2="${cardX + cardW}" y2="${height - 8}"/>
      </g>
      <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" fill="none" stroke="${theme.border}" stroke-dasharray="4 4" stroke-width="1"/>
    `
    : '';

  const cornerMarks = `
    <g stroke="${theme.muted}" stroke-width="1.2" fill="none" opacity="0.6">
      <path d="M ${cardX + 10} ${cardY + 20} V ${cardY + 10} H ${cardX + 20}"/>
      <path d="M ${cardX + cardW - 20} ${cardY + 10} H ${cardX + cardW - 10} V ${cardY + 20}"/>
      <path d="M ${cardX + 10} ${cardY + cardH - 20} V ${cardY + cardH - 10} H ${cardX + 20}"/>
      <path d="M ${cardX + cardW - 20} ${cardY + cardH - 10} H ${cardX + cardW - 10} V ${cardY + cardH - 20}"/>
    </g>
  `;

  const wallpaperSafeZone = isWallpaper
    ? `
      <text x="${width / 2}" y="76" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="1.2" fill="${theme.muted}" opacity="0.65">LOCK-SCREEN SAFE ZONE</text>
      <line x1="${innerX}" y1="140" x2="${innerX + innerW}" y2="140" stroke="${theme.divider}" stroke-dasharray="3 3" stroke-width="1"/>
    `
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${isCutout ? '#FFFFFF' : theme.bg}"/>
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
  ${cropMarks}
  ${cornerMarks}
  ${wallpaperSafeZone}
  <circle cx="${innerX + 4}" cy="${headerY + 5}" r="4" fill="#E84C14"/>
  <text x="${innerX + 14}" y="${headerY + 9}" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="0.9" fill="${theme.fg}">${escapeXml(meta.kicker)}</text>
  <text x="${innerX + innerW}" y="${headerY + 9}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" font-weight="500" fill="${theme.muted}">${escapeXml(meta.badge)}</text>
  <line x1="${innerX}" y1="${headerY + 20}" x2="${innerX + innerW}" y2="${headerY + 20}" stroke="${theme.divider}" stroke-width="1"/>

  <rect x="${qrX}" y="${qrY}" width="${qrBoxSize}" height="${qrBoxSize}" rx="3" fill="${theme.bg}" stroke="${theme.qrBorder}" stroke-width="1"/>
  <svg x="${qrX + qrPad}" y="${qrY + qrPad}" width="${qrInner}" height="${qrInner}" viewBox="0 0 ${matrix.size} ${matrix.size}"${state.qrStyle === 'square' ? ' shape-rendering="crispEdges"' : ''}>
    ${modulesSvg}
  </svg>

  <line x1="${innerX}" y1="${footerY - 12}" x2="${innerX + innerW}" y2="${footerY - 12}" stroke="${theme.divider}" stroke-width="1"/>
  <text x="${innerX}" y="${footerY + 4}" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${theme.muted}">${escapeXml(meta.primaryLabel)}</text>
  <text x="${innerX}" y="${footerY + 28}" font-family="Inter, sans-serif" font-size="20" font-weight="600" fill="${theme.fg}">${escapeXml(truncateText(meta.primaryValue, 26))}</text>

  <text x="${innerX}" y="${footerY + 52}" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${theme.muted}">${escapeXml(meta.secondaryLabel)}</text>
  <text x="${innerX}" y="${footerY + 70}" font-family="JetBrains Mono, monospace" font-size="13" font-weight="500" fill="${theme.fg}">${escapeXml(truncateText(meta.secondaryValue, 32))}</text>
  <text x="${innerX + innerW}" y="${footerY + 70}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" font-weight="500" fill="${theme.muted}">ECC-${state.ecc}</text>

  <line x1="${innerX}" y1="${footerY + 86}" x2="${innerX + innerW}" y2="${footerY + 86}" stroke="${theme.divider}" stroke-width="1"/>
  <text x="${innerX}" y="${footerY + 104}" font-family="Inter, sans-serif" font-size="11.5" fill="${theme.muted}">${escapeXml(truncateText(meta.helperCopy, 52))}</text>
</svg>`;

  return { svg, width, height };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(svgString: string, filename: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, filename);
}

export async function renderCardPngBlob(
  state: EditorState,
  matrix: QrMatrixResult,
  scale = 3
): Promise<{ blob: Blob; filename: string; width: number; height: number }> {
  const { svg, width, height } = buildCardSvg(state, matrix);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG card'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode PNG'));
      }, 'image/png');
    });

    const safeSlug = getCardMetadata(state)
      .primaryValue.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return {
      blob,
      filename: `burnerqr-${safeSlug || 'card'}.png`,
      width: width * scale,
      height: height * scale,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadCardPng(
  state: EditorState,
  matrix: QrMatrixResult,
  scale = 3
): Promise<{ width: number; height: number }> {
  const { blob, filename, width, height } = await renderCardPngBlob(
    state,
    matrix,
    scale
  );
  triggerDownload(blob, filename);
  return { width, height };
}

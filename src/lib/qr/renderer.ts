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
    bg: '#2B2118',
    fg: '#FAF6EE',
    muted: '#D2C5B4',
    border: '#5A4636',
    qrBorder: 'rgba(250, 246, 238, 0.28)',
    divider: 'rgba(250, 246, 238, 0.22)',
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
  forest: {
    id: 'forest',
    label: 'Forest',
    bg: '#13261E',
    fg: '#ECF5F0',
    muted: '#9ABCAE',
    border: '#2B4D3E',
    qrBorder: 'rgba(236, 245, 240, 0.25)',
    divider: 'rgba(236, 245, 240, 0.22)',
    statusLabel: 'Verified Scannable • Forest Contrast',
  },
  cobalt: {
    id: 'cobalt',
    label: 'Cobalt',
    bg: '#123985',
    fg: '#F5F8FF',
    muted: '#B7CCF5',
    border: '#315CB3',
    qrBorder: 'rgba(245, 248, 255, 0.28)',
    divider: 'rgba(245, 248, 255, 0.22)',
    statusLabel: 'Verified Scannable • Cobalt Contrast',
  },
  terracotta: {
    id: 'terracotta',
    label: 'Terracotta',
    bg: '#8A2914',
    fg: '#FFF8F5',
    muted: '#F2C9BE',
    border: '#B84A32',
    qrBorder: 'rgba(255, 248, 245, 0.28)',
    divider: 'rgba(255, 248, 245, 0.22)',
    statusLabel: 'Verified Scannable • Terracotta Contrast',
  },
  'mint-lab': {
    id: 'mint-lab',
    label: 'Mint Lab',
    bg: '#DCEEE5',
    fg: '#10281E',
    muted: '#46695A',
    border: '#A7CEBB',
    qrBorder: 'rgba(16, 40, 30, 0.24)',
    divider: 'rgba(16, 40, 30, 0.2)',
    statusLabel: 'Verified Scannable • Mint Contrast',
  },
  ochre: {
    id: 'ochre',
    label: 'Ochre',
    bg: '#F2D88F',
    fg: '#1F190C',
    muted: '#5C4D2B',
    border: '#CBB065',
    qrBorder: 'rgba(31, 25, 12, 0.25)',
    divider: 'rgba(31, 25, 12, 0.2)',
    statusLabel: 'Verified Scannable • Ochre Contrast',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    bg: '#2A2F36',
    fg: '#F2F4F7',
    muted: '#AEB6C2',
    border: '#49525E',
    qrBorder: 'rgba(242, 244, 247, 0.25)',
    divider: 'rgba(242, 244, 247, 0.2)',
    statusLabel: 'Verified Scannable • Slate Contrast',
  },
};

function isFinderModule(r: number, c: number, size: number): boolean {
  if (r < 7 && c < 7) return true;
  if (r < 7 && c >= size - 7) return true;
  if (r >= size - 7 && c < 7) return true;
  return false;
}

function renderLeafPath(x: number, y: number, s: number, rad: number): string {
  const x1 = (x + rad).toFixed(2);
  const x2 = (x + s).toFixed(2);
  const x3 = (x + s - rad).toFixed(2);
  const x0 = x.toFixed(2);
  const y0 = y.toFixed(2);
  const y1 = (y + rad).toFixed(2);
  const y2 = (y + s).toFixed(2);
  const y3 = (y + s - rad).toFixed(2);
  return `M ${x1} ${y0} H ${x2} V ${y3} A ${rad} ${rad} 0 0 1 ${x3} ${y2} H ${x0} V ${y1} A ${rad} ${rad} 0 0 1 ${x1} ${y0} Z`;
}

export type QrSvgShape =
  | { type: 'rect'; x: string; y: string; width: string; height: string; rx?: string }
  | { type: 'circle'; cx: string; cy: string; r: string }
  | { type: 'polygon'; points: string }
  | { type: 'path'; d: string };

function sanitizeHexColor(hex: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#1C1B18';
}

export function buildQrShapes(matrix: boolean[][], style: QrStyle): QrSvgShape[] {
  const size = matrix.length;
  const shapes: QrSvgShape[] = [];

  if (style === 'bars') {
    for (let c = 0; c < size; c++) {
      let r = 0;
      while (r < size) {
        if (!matrix[r][c]) {
          r++;
          continue;
        }
        if (isFinderModule(r, c, size)) {
          shapes.push({ type: 'rect', x: String(c), y: String(r), width: '1', height: '1' });
          r++;
          continue;
        }
        const start = r;
        while (r < size && matrix[r][c] && !isFinderModule(r, c, size)) {
          r++;
        }
        const len = r - start;
        shapes.push({
          type: 'rect',
          x: (c + 0.12).toFixed(2),
          y: (start + 0.04).toFixed(2),
          width: '0.76',
          height: (len - 0.08).toFixed(2),
          rx: '0.38',
        });
      }
    }
    return shapes;
  }

  for (let r = 0; r < size; r++) {
    const row = matrix[r];
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue;
      if (style === 'pixel') {
        shapes.push({
          type: 'circle',
          cx: (c + 0.5).toFixed(2),
          cy: (r + 0.5).toFixed(2),
          r: '0.42',
        });
      } else if (style === 'rounded') {
        shapes.push({
          type: 'rect',
          x: (c + 0.04).toFixed(2),
          y: (r + 0.04).toFixed(2),
          width: '0.92',
          height: '0.92',
          rx: '0.28',
        });
      } else if (style === 'diamond') {
        if (isFinderModule(r, c, size)) {
          shapes.push({
            type: 'rect',
            x: (c + 0.04).toFixed(2),
            y: (r + 0.04).toFixed(2),
            width: '0.92',
            height: '0.92',
            rx: '0.18',
          });
        } else {
          const cx = (c + 0.5).toFixed(2);
          const cy = (r + 0.5).toFixed(2);
          const top = (r + 0.04).toFixed(2);
          const bottom = (r + 0.96).toFixed(2);
          const left = (c + 0.04).toFixed(2);
          const right = (c + 0.96).toFixed(2);
          shapes.push({
            type: 'polygon',
            points: `${cx},${top} ${right},${cy} ${cx},${bottom} ${left},${cy}`,
          });
        }
      } else if (style === 'leaf') {
        if (isFinderModule(r, c, size)) {
          shapes.push({
            type: 'rect',
            x: (c + 0.04).toFixed(2),
            y: (r + 0.04).toFixed(2),
            width: '0.92',
            height: '0.92',
            rx: '0.2',
          });
        } else {
          shapes.push({
            type: 'path',
            d: renderLeafPath(c + 0.03, r + 0.03, 0.94, 0.42),
          });
        }
      } else {
        shapes.push({ type: 'rect', x: String(c), y: String(r), width: '1', height: '1' });
      }
    }
  }
  return shapes;
}

export function renderQrModulesSvg(
  matrix: boolean[][],
  style: QrStyle,
  fg: string
): string {
  const safeFg = sanitizeHexColor(fg);
  const shapes = buildQrShapes(matrix, style);
  return shapes
    .map((shape) => {
      if (shape.type === 'circle') {
        return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}" fill="${safeFg}"/>`;
      }
      if (shape.type === 'polygon') {
        return `<polygon points="${shape.points}" fill="${safeFg}"/>`;
      }
      if (shape.type === 'path') {
        return `<path d="${shape.d}" fill="${safeFg}"/>`;
      }
      const rxAttr = shape.rx ? ` rx="${shape.rx}"` : '';
      return `<rect x="${shape.x}" y="${shape.y}" width="${shape.width}" height="${shape.height}"${rxAttr} fill="${safeFg}"/>`;
    })
    .join('');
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
  secondarySubValue?: string;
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
  const email = state.vcard.email.trim();

  if (org && phone) {
    return {
      kicker: 'VCARD CONTACT',
      badge: 'VCARD 3.0',
      primaryLabel: 'CONTACT NAME',
      primaryValue: state.vcard.name.trim() || 'Unnamed Contact',
      secondaryLabel: 'ORGANIZATION & PHONE',
      secondaryValue: org,
      secondarySubValue: phone,
      helperCopy: 'Scan with your camera to save contact card',
    };
  }

  return {
    kicker: 'VCARD CONTACT',
    badge: 'VCARD 3.0',
    primaryLabel: 'CONTACT NAME',
    primaryValue: state.vcard.name.trim() || 'Unnamed Contact',
    secondaryLabel: org ? 'ORGANIZATION' : phone ? 'PHONE' : 'DETAILS',
    secondaryValue: org || phone || email || 'CONTACT',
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
  const isDecorated = state.cardDecor === 'decorated';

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
  const qrY = headerY + (isDecorated ? 40 : 34);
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

  let surfaceDefs = '';
  let surfaceDecor = '';

  if (isDecorated) {
    if (state.surfaceTheme === 'blueprint') {
      surfaceDefs = `
        <pattern id="card-tex" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="${theme.fg}" stroke-width="0.6" opacity="0.09"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'bench-paper') {
      surfaceDefs = `
        <pattern id="card-tex" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="0.8" fill="${theme.muted}" opacity="0.22"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'obsidian') {
      surfaceDefs = `
        <pattern id="card-tex" width="6" height="6" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="6" y2="0" stroke="${theme.fg}" stroke-width="0.6" opacity="0.06"/>
        </pattern>
      `;
      surfaceDecor = `
        <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>
        <rect x="${cardX}" y="${cardY}" width="${cardW}" height="3" fill="#E84C14"/>
      `;
    } else if (state.surfaceTheme === 'hospitality') {
      surfaceDecor = `
        <rect x="${cardX + 7}" y="${cardY + 7}" width="${cardW - 14}" height="${cardH - 14}" rx="${isCutout ? 0 : 4}" fill="none" stroke="${theme.border}" stroke-width="1" opacity="0.75"/>
      `;
    } else if (state.surfaceTheme === 'forest') {
      surfaceDefs = `
        <pattern id="card-tex" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="12" stroke="${theme.fg}" stroke-width="0.7" opacity="0.08"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'cobalt') {
      surfaceDefs = `
        <pattern id="card-tex" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 12 9 V 15 M 9 12 H 15" stroke="${theme.fg}" stroke-width="0.75" opacity="0.14"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'terracotta') {
      surfaceDefs = `
        <pattern id="card-tex" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 0 5 H 10 M 5 0 V 10" stroke="${theme.fg}" stroke-width="0.5" opacity="0.08"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'mint-lab') {
      surfaceDefs = `
        <pattern id="card-tex" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M 12 0 L 0 0 0 12" fill="none" stroke="${theme.fg}" stroke-width="0.5" opacity="0.08"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'ochre') {
      surfaceDefs = `
        <pattern id="card-tex" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="0.85" fill="${theme.fg}" opacity="0.14"/>
          <circle cx="10.5" cy="10.5" r="0.85" fill="${theme.fg}" opacity="0.14"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    } else if (state.surfaceTheme === 'slate') {
      surfaceDefs = `
        <pattern id="card-tex" width="8" height="8" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke="${theme.fg}" stroke-width="0.6" opacity="0.08"/>
        </pattern>
      `;
      surfaceDecor = `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="url(#card-tex)"/>`;
    }
  }

  const wallpaperSafeZone = isWallpaper
    ? `
      <text x="${width / 2}" y="76" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="1.2" fill="${theme.muted}" opacity="0.65">LOCK-SCREEN SAFE ZONE</text>
      <line x1="${innerX}" y1="140" x2="${innerX + innerW}" y2="140" stroke="${theme.divider}" stroke-dasharray="3 3" stroke-width="1"/>
    `
    : '';

  const modeIconSvg = !isDecorated
    ? ''
    : state.mode === 'wifi'
      ? `<g transform="translate(${innerX + 12}, ${headerY - 1})" stroke="${theme.fg}" stroke-width="1.4" fill="none" stroke-linecap="round">
          <path d="M 1.5 4.2 A 6.5 6.5 0 0 1 10.5 4.2"/>
          <path d="M 3.3 6.5 A 3.8 3.8 0 0 1 8.7 6.5"/>
          <circle cx="6" cy="9" r="0.9" fill="${theme.fg}" stroke="none"/>
        </g>`
      : state.mode === 'link'
        ? `<g transform="translate(${innerX + 12}, ${headerY - 1})" stroke="${theme.fg}" stroke-width="1.35" fill="none" stroke-linecap="round">
            <path d="M 4.5 7.5 L 7.5 4.5"/>
            <path d="M 5.8 3.2 L 7.2 1.8 A 2.2 2.2 0 0 1 10.3 4.9 L 8.9 6.3"/>
            <path d="M 6.2 8.8 L 4.8 10.2 A 2.2 2.2 0 0 1 1.7 7.1 L 3.1 5.7"/>
          </g>`
        : `<g transform="translate(${innerX + 12}, ${headerY - 1})" stroke="${theme.fg}" stroke-width="1.35" fill="none" stroke-linecap="round">
            <circle cx="6" cy="3.8" r="2"/>
            <path d="M 2.2 9.8 A 3.8 3.8 0 0 1 9.8 9.8"/>
          </g>`;

  const kickerX = isDecorated ? innerX + 29 : innerX + 14;
  const badgeText = escapeXml(meta.badge);
  const badgeW = Math.max(66, meta.badge.length * 6.8 + 16);
  const badgePill = isDecorated
    ? `
      <rect x="${innerX + innerW - badgeW}" y="${headerY - 5}" width="${badgeW}" height="18" rx="3" fill="${theme.fg}" fill-opacity="0.07" stroke="${theme.divider}" stroke-width="0.8"/>
      <text x="${innerX + innerW - badgeW / 2}" y="${headerY + 7.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600" fill="${theme.fg}" opacity="0.85">${badgeText}</text>
    `
    : `<text x="${innerX + innerW}" y="${headerY + 9}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" font-weight="500" fill="${theme.muted}">${badgeText}</text>`;

  const qrViewfinder = isDecorated
    ? `
      <g stroke="#E84C14" stroke-width="1.8" fill="none" stroke-linecap="square">
        <path d="M ${qrX - 5} ${qrY + 9} V ${qrY - 5} H ${qrX + 9}"/>
        <path d="M ${qrX + qrBoxSize - 9} ${qrY - 5} H ${qrX + qrBoxSize + 5} V ${qrY + 9}"/>
        <path d="M ${qrX - 5} ${qrY + qrBoxSize - 9} V ${qrY + qrBoxSize + 5} H ${qrX + 9}"/>
        <path d="M ${qrX + qrBoxSize - 9} ${qrY + qrBoxSize + 5} H ${qrX + qrBoxSize + 5} V ${qrY + qrBoxSize - 9}"/>
      </g>
      <text x="${cardX + cardW / 2}" y="${qrY - 8}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1.4" fill="${theme.muted}" opacity="0.65">SCAN TARGET</text>
    `
    : '';

  const hasSubValue = Boolean(meta.secondarySubValue);
  const subValueOffset = hasSubValue ? 18 : 0;

  const eccText = `ECC-${state.ecc}`;
  const eccBadge = isDecorated
    ? `
      <rect x="${innerX + innerW - 50}" y="${footerY + 62}" width="50" height="17" rx="3" fill="${theme.fg}" fill-opacity="0.07" stroke="${theme.divider}" stroke-width="0.8"/>
      <text x="${innerX + innerW - 25}" y="${footerY + 74}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600" fill="${theme.fg}" opacity="0.85">${eccText}</text>
    `
    : `<text x="${innerX + innerW}" y="${footerY + 75}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" font-weight="500" fill="${theme.muted}">${eccText}</text>`;

  const secondarySubLine = meta.secondarySubValue
    ? `<text x="${innerX}" y="${footerY + 95}" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="500" fill="${theme.fg}">${escapeXml(truncateText(meta.secondarySubValue, 32))}</text>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${surfaceDefs ? `<defs>${surfaceDefs}</defs>` : ''}
  <rect width="${width}" height="${height}" fill="${isCutout ? '#FFFFFF' : theme.bg}"/>
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${isCutout ? 0 : 8}" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
  ${surfaceDecor}
  ${cropMarks}
  ${cornerMarks}
  ${wallpaperSafeZone}
  <circle cx="${innerX + 4}" cy="${headerY + 5}" r="4" fill="#E84C14"/>
  ${modeIconSvg}
  <text x="${kickerX}" y="${headerY + 9}" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="0.9" fill="${theme.fg}">${escapeXml(meta.kicker)}</text>
  ${badgePill}
  <line x1="${innerX}" y1="${headerY + 20}" x2="${innerX + innerW}" y2="${headerY + 20}" stroke="${theme.divider}" stroke-width="1"/>

  ${qrViewfinder}
  <rect x="${qrX}" y="${qrY}" width="${qrBoxSize}" height="${qrBoxSize}" rx="3" fill="${theme.bg}" stroke="${theme.qrBorder}" stroke-width="1"/>
  <svg x="${qrX + qrPad}" y="${qrY + qrPad}" width="${qrInner}" height="${qrInner}" viewBox="0 0 ${matrix.size} ${matrix.size}"${state.qrStyle === 'square' ? ' shape-rendering="crispEdges"' : ''}>
    ${modulesSvg}
  </svg>

  <line x1="${innerX}" y1="${footerY - 10}" x2="${innerX + innerW}" y2="${footerY - 10}" stroke="${theme.divider}" stroke-width="1"/>
  <text x="${innerX}" y="${footerY + 6}" font-family="Inter, sans-serif" font-size="10" font-weight="600" letter-spacing="0.9" fill="${theme.muted}">${escapeXml(meta.primaryLabel)}</text>
  <text x="${innerX}" y="${footerY + 31}" font-family="Inter, sans-serif" font-size="21" font-weight="700" fill="${theme.fg}">${escapeXml(truncateText(meta.primaryValue, 26))}</text>

  <text x="${innerX}" y="${footerY + 57}" font-family="Inter, sans-serif" font-size="10" font-weight="600" letter-spacing="0.9" fill="${theme.muted}">${escapeXml(meta.secondaryLabel)}</text>
  <text x="${innerX}" y="${footerY + 76}" font-family="JetBrains Mono, monospace" font-size="13.5" font-weight="500" fill="${theme.fg}">${escapeXml(truncateText(meta.secondaryValue, 28))}</text>
  ${eccBadge}
  ${secondarySubLine}

  <line x1="${innerX}" y1="${footerY + 94 + subValueOffset}" x2="${innerX + innerW}" y2="${footerY + 94 + subValueOffset}" stroke="${theme.divider}" stroke-width="1"/>
  <text x="${innerX}" y="${footerY + 114 + subValueOffset}" font-family="Inter, sans-serif" font-size="11.5" fill="${theme.muted}">${escapeXml(truncateText(meta.helperCopy, 52))}</text>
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

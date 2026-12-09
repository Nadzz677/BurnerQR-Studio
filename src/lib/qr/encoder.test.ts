import { describe, expect, it } from 'vitest';
import {
  buildPayload,
  buildVcardPayload,
  buildWifiPayload,
  calculateContrastRatio,
  escapeVcardField,
  escapeWifiField,
  generateQrMatrix,
  type EditorState,
} from './encoder';
import { CARD_THEMES, buildCardSvg, getCardMetadata, renderQrModulesSvg } from './renderer';

describe('QR Payload Encoder', () => {
  it('escapes special characters in Wi-Fi SSID and password', () => {
    expect(escapeWifiField('My;Net:Work,"\\')).toBe('My\\;Net\\:Work\\,\\"\\\\');

    const payload = buildWifiPayload({
      ssid: 'Cafe;Guest:5G',
      password: 'pass,word"1\\2',
      security: 'WPA2/WPA3',
      hidden: true,
    });
    expect(payload).toBe('WIFI:T:WPA;S:Cafe\\;Guest\\:5G;P:pass\\,word\\"1\\\\2;H:true;;');
  });

  it('builds nopass Wi-Fi payload cleanly without password', () => {
    const payload = buildWifiPayload({
      ssid: 'LOBBY_FREE',
      password: 'ignored',
      security: 'None',
      hidden: false,
    });
    expect(payload).toBe('WIFI:T:nopass;S:LOBBY_FREE;P:;H:false;;');
  });

  it('formats vCard 3.0 payload with escaped delimiters', () => {
    expect(escapeVcardField('Studio; A, B')).toBe('Studio\\; A\\, B');
    const vcard = buildVcardPayload({
      name: 'Dieter Lindqvist',
      org: 'Kronberg; Industrial',
      phone: '+49 6173 90210',
      email: 'dieter@kronberg.ch',
    });

    expect(vcard).toContain('BEGIN:VCARD\nVERSION:3.0');
    expect(vcard).toContain('FN:Dieter Lindqvist');
    expect(vcard).toContain('ORG:Kronberg\\; Industrial');
    expect(vcard).toContain('TEL;TYPE=CELL:+49 6173 90210');
    expect(vcard).toContain('EMAIL:dieter@kronberg.ch');
    expect(vcard.endsWith('END:VCARD')).toBe(true);
  });

  it('generates valid QR matrices via uqr for all ECC levels', () => {
    const state: EditorState = {
      mode: 'wifi',
      wifi: {
        ssid: 'BRAUN_LAB_5G',
        password: 'Tactile-Grid-09!',
        security: 'WPA2/WPA3',
        hidden: false,
      },
      link: { title: 'TEMP', payload: 'https://example.com' },
      vcard: { name: 'Ada', org: '', phone: '', email: '' },
      surfaceTheme: 'bench-paper',
      qrStyle: 'square',
      cardFormat: 'Standard Card',
      ecc: 'H',
      showPasswordOnCard: false,
      timer: '24 Hours',
    };

    const payload = buildPayload(state);
    for (const ecc of ['L', 'M', 'Q', 'H'] as const) {
      const matrix = generateQrMatrix(payload, ecc);
      expect(matrix.size).toBeGreaterThanOrEqual(21);
      expect(matrix.data.length).toBe(matrix.size);
      expect(matrix.data[0].length).toBe(matrix.size);
      expect(matrix.byteLength).toBe(new TextEncoder().encode(payload).length);
    }
  });

  it('computes accurate WCAG contrast ratios for all card themes', () => {
    for (const theme of Object.values(CARD_THEMES)) {
      const result = calculateContrastRatio(theme.fg, theme.bg);
      expect(result.scannable).toBe(true);
      expect(result.ratio).toBeGreaterThan(10);
      expect(result.formatted).toMatch(/^\d+\.\d:1$/);
    }
  });

  it('renders square, rounded, and pixel SVG modules', () => {
    const matrix = generateQrMatrix('https://burnerqr.local', 'M');
    const square = renderQrModulesSvg(matrix.data, 'square', '#1C1B18');
    const rounded = renderQrModulesSvg(matrix.data, 'rounded', '#1C1B18');
    const pixel = renderQrModulesSvg(matrix.data, 'pixel', '#1C1B18');

    expect(square).toContain('<rect x=');
    expect(rounded).toContain('rx="0.28"');
    expect(pixel).toContain('<circle cx=');
  });

  it('displays optional Wi-Fi guestNote on card metadata and SVG without altering QR payload', () => {
    const state: EditorState = {
      mode: 'wifi',
      wifi: {
        ssid: 'VILLA_GUEST',
        password: 'sunlight-2026',
        security: 'WPA2/WPA3',
        hidden: false,
        guestNote: 'Room 4B • Checkout 11:00 AM',
      },
      link: { title: 'TEMP', payload: 'https://example.com' },
      vcard: { name: 'Ada', org: '', phone: '', email: '' },
      surfaceTheme: 'hospitality',
      qrStyle: 'rounded',
      cardFormat: 'Standard Card',
      ecc: 'M',
      showPasswordOnCard: true,
      timer: '24 Hours',
    };

    const payload = buildPayload(state);
    expect(payload).toBe('WIFI:T:WPA;S:VILLA_GUEST;P:sunlight-2026;H:false;;');

    const meta = getCardMetadata(state);
    expect(meta.helperCopy).toBe('Room 4B • Checkout 11:00 AM');

    const matrix = generateQrMatrix(payload, state.ecc);
    const { svg } = buildCardSvg(state, matrix);
    expect(svg).toContain('Room 4B • Checkout 11:00 AM');
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildPayload,
  buildVcardPayload,
  buildWifiPayload,
  calculateContrastRatio,
  escapeVcardField,
  escapeWifiField,
  generateQrMatrix,
  generateStrongPassword,
  type EditorState,
} from './encoder';
import { CARD_THEMES, buildCardSvg, getCardMetadata, renderQrModulesSvg } from './renderer';
import { computeExpiry, vaultStore } from '../vault/vault.svelte';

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
      cardDecor: 'decorated',
      ecc: 'H',
      showPasswordOnCard: false,
      timer: '24 Hours',
      customTimerValue: 30,
      customTimerUnit: 'minutes',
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

  it('computes accurate WCAG contrast ratios for all 10 card themes', () => {
    const themeKeys = Object.keys(CARD_THEMES);
    expect(themeKeys.length).toBe(10);
    for (const theme of Object.values(CARD_THEMES)) {
      const result = calculateContrastRatio(theme.fg, theme.bg);
      expect(result.scannable).toBe(true);
      expect(result.ratio).toBeGreaterThan(7);
      expect(result.formatted).toMatch(/^\d+\.\d:1$/);
    }
  });

  it('renders all 6 QR module styles (square, rounded, pixel, diamond, bars, leaf)', () => {
    const matrix = generateQrMatrix('https://burnerqr.local', 'M');
    const square = renderQrModulesSvg(matrix.data, 'square', '#1C1B18');
    const rounded = renderQrModulesSvg(matrix.data, 'rounded', '#1C1B18');
    const pixel = renderQrModulesSvg(matrix.data, 'pixel', '#1C1B18');
    const diamond = renderQrModulesSvg(matrix.data, 'diamond', '#1C1B18');
    const bars = renderQrModulesSvg(matrix.data, 'bars', '#1C1B18');
    const leaf = renderQrModulesSvg(matrix.data, 'leaf', '#1C1B18');

    expect(square).toContain('<rect x=');
    expect(rounded).toContain('rx="0.28"');
    expect(pixel).toContain('<circle cx=');
    expect(diamond).toContain('<polygon points=');
    expect(bars).toContain('rx="0.38"');
    expect(leaf).toContain('<path d=');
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
      cardDecor: 'decorated',
      ecc: 'M',
      showPasswordOnCard: true,
      timer: '24 Hours',
      customTimerValue: 30,
      customTimerUnit: 'minutes',
    };

    const payload = buildPayload(state);
    expect(payload).toBe('WIFI:T:WPA;S:VILLA_GUEST;P:sunlight-2026;H:false;;');

    const meta = getCardMetadata(state);
    expect(meta.helperCopy).toBe('Room 4B • Checkout 11:00 AM');

    const matrix = generateQrMatrix(payload, state.ecc);
    const { svg } = buildCardSvg(state, matrix);
    expect(svg).toContain('Room 4B • Checkout 11:00 AM');
  });

  it('renders decorated surface textures and spec-plate footer when cardDecor is decorated, and omits them in minimal mode', () => {
    const base: EditorState = {
      mode: 'link',
      wifi: { ssid: 'NET', password: 'secret', security: 'WPA2/WPA3', hidden: false },
      link: { title: 'Github Nadzz677', payload: 'https://github.com/Nadzz677' },
      vcard: { name: 'Ada', org: '', phone: '', email: '' },
      surfaceTheme: 'blueprint',
      qrStyle: 'square',
      cardFormat: 'Standard Card',
      cardDecor: 'decorated',
      ecc: 'H',
      showPasswordOnCard: false,
      timer: '24 Hours',
      customTimerValue: 30,
      customTimerUnit: 'minutes',
    };

    const matrix = generateQrMatrix(buildPayload(base), base.ecc);
    const decoratedSvg = buildCardSvg(base, matrix).svg;
    expect(decoratedSvg).toContain('id="card-tex"');
    expect(decoratedSvg).toContain('SCAN TARGET');

    const minimalSvg = buildCardSvg({ ...base, cardDecor: 'minimal' }, matrix).svg;
    expect(minimalSvg).not.toContain('id="card-tex"');
    expect(minimalSvg).not.toContain('SCAN TARGET');
  });

  it('computes Custom auto-wipe expiry accurately for minutes, hours, and days', () => {
    const base = 1_700_000_000_000;
    expect(computeExpiry('Custom', base, 15, 'minutes')).toEqual({
      expiresAt: base + 15 * 60 * 1000,
      singleScan: false,
    });
    expect(computeExpiry('Custom', base, 6, 'hours')).toEqual({
      expiresAt: base + 6 * 60 * 60 * 1000,
      singleScan: false,
    });
    expect(computeExpiry('Custom', base, 3, 'days')).toEqual({
      expiresAt: base + 3 * 24 * 60 * 60 * 1000,
      singleScan: false,
    });
    expect(computeExpiry('Custom', base, 0, 'minutes')).toEqual({
      expiresAt: base + 60 * 1000,
      singleScan: false,
    });
  });

  it('exports and imports Vault JSON while skipping expired entries', async () => {
    await vaultStore.purgeAll();
    const saved = await vaultStore.saveFromEditor({
      mode: 'wifi',
      wifi: {
        ssid: 'TRANSFER_NET',
        password: 'amber-orbit-9021',
        security: 'WPA2/WPA3',
        hidden: false,
        guestNote: 'Desk 4B',
      },
      link: { title: '', payload: '' },
      vcard: { name: '', org: '', phone: '', email: '' },
      surfaceTheme: 'hospitality',
      qrStyle: 'bars',
      cardFormat: 'Standard Card',
      cardDecor: 'decorated',
      ecc: 'H',
      showPasswordOnCard: false,
      timer: 'Custom',
      customTimerValue: 45,
      customTimerUnit: 'minutes',
    });

    const exported = JSON.parse(vaultStore.exportVaultJson()) as {
      version: number;
      entries: Array<Record<string, unknown>>;
    };
    expect(exported.version).toBe(1);
    expect(exported.entries.length).toBe(1);

    // Inject an expired card into the JSON payload
    exported.entries.push({
      ...exported.entries[0],
      id: 'v-expired-test',
      label: 'EXPIRED_NET',
      expiresAt: Date.now() - 10_000,
    });

    await vaultStore.purgeAll();
    const res = await vaultStore.importVaultJson(JSON.stringify(exported));
    expect(res).toEqual({ imported: 1, skippedExpired: 1 });
    expect(vaultStore.entries.length).toBe(1);
    expect(vaultStore.entries[0].id).toBe(saved.id);
    expect(vaultStore.entries[0].wifi.guestNote).toBe('Desk 4B');
  });

  it('prevents vCard CR/LF injection in phone and email fields', () => {
    const vcard = buildVcardPayload({
      name: 'Ada Lovelace',
      org: 'Analytical Engine',
      phone: '+44 123\nURL:https://evil.example',
      email: 'ada@example.com\r\nNOTE:injected',
    });
    expect(vcard).not.toContain('\nURL:');
    expect(vcard).not.toContain('\nNOTE:');
    expect(vcard).toContain('TEL;TYPE=CELL:+44 123URL:https://evil.example');
  });

  it('handles oversized payloads gracefully without throwing', () => {
    // 4000 uppercase alphanumeric chars fit in V40-L (max 4296) via ECC step-down
    const stepped = generateQrMatrix('A'.repeat(4000), 'H');
    expect(stepped.overflow).toBe(false);
    expect(stepped.effectiveEcc).toBe('L');

    // 4000 lowercase byte-mode chars exceed V40-L (max 2953) and truncate safely
    const hugeBytes = generateQrMatrix('a'.repeat(4000), 'H');
    expect(hugeBytes.overflow).toBe(true);
    expect(hugeBytes.effectiveEcc).toBe('L');
    expect(hugeBytes.size).toBeGreaterThanOrEqual(21);
  });

  it('sanitizes tampered enum values on Vault JSON import', async () => {
    await vaultStore.purgeAll();
    const tampered = JSON.stringify({
      version: 1,
      entries: [
        {
          id: 'v-tampered',
          label: 'Tampered Card',
          mode: 'wifi',
          wifi: { ssid: 'TEST', password: 'pw', security: 'HACKED', hidden: false },
          link: { title: '', payload: '' },
          vcard: { name: '', org: '', phone: '', email: '' },
          surfaceTheme: '__proto__',
          qrStyle: 'evil-script',
          cardFormat: 'Unknown',
          cardDecor: 'evil',
          ecc: 'Z',
          timer: 'Forever',
          customTimerValue: 99999,
          customTimerUnit: 'centuries',
          expiresAt: null,
          singleScan: false,
        },
      ],
    });

    const res = await vaultStore.importVaultJson(tampered);
    expect(res.imported).toBe(1);
    const entry = vaultStore.entries[0];
    expect(entry.surfaceTheme).toBe('bench-paper');
    expect(entry.qrStyle).toBe('square');
    expect(entry.ecc).toBe('H');
    expect(entry.wifi.security).toBe('WPA2/WPA3');
    expect(entry.customTimerValue).toBe(999);
    expect(entry.customTimerUnit).toBe('minutes');
  });

  it('generates a 20-character random password with letters, numbers, and symbols', () => {
    const pw = generateStrongPassword(20);
    expect(pw.length).toBe(20);
    expect(pw).toMatch(/[a-z]/);
    expect(pw).toMatch(/[A-Z]/);
    expect(pw).toMatch(/[0-9]/);
    expect(pw).toMatch(/[!@#$%^&*\-_=+?]/);
  });

  it('renders distinct SVG layouts for all 6 card formats', () => {
    const base: EditorState = {
      mode: 'wifi',
      wifi: { ssid: 'TEST_NET', password: 'secret-password', security: 'WPA2/WPA3', hidden: false },
      link: { title: '', payload: '' },
      vcard: { name: '', org: '', phone: '', email: '' },
      surfaceTheme: 'bench-paper',
      qrStyle: 'square',
      cardFormat: 'Standard Card',
      cardDecor: 'decorated',
      ecc: 'M',
      showPasswordOnCard: false,
      timer: '24 Hours',
      customTimerValue: 30,
      customTimerUnit: 'minutes',
    };

    const matrix = generateQrMatrix(buildPayload(base), base.ecc);
    const std = buildCardSvg({ ...base, cardFormat: 'Standard Card' }, matrix);
    const wall = buildCardSvg({ ...base, cardFormat: 'Lock-Screen 9:16' }, matrix);
    const cut = buildCardSvg({ ...base, cardFormat: 'Print Cutout' }, matrix);
    const sq = buildCardSvg({ ...base, cardFormat: 'Square 1:1' }, matrix);
    const wide = buildCardSvg({ ...base, cardFormat: 'Wide Badge' }, matrix);
    const tent = buildCardSvg({ ...base, cardFormat: 'Table Tent' }, matrix);

    expect(std.width).toBe(440);
    expect(wall.height).toBeGreaterThan(std.height);
    expect(cut.width).toBe(480);
    expect(sq.width).toBe(460);
    expect(wide.width).toBe(640);
    expect(wide.width).toBeGreaterThan(wide.height);
    expect(tent.svg).toContain('FOLD LINE (TABLE TENT)');
  });
});

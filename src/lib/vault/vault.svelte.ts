import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AutoWipeTimer,
  CardDecor,
  CardFormat,
  CardTheme,
  CustomTimerUnit,
  EccLevel,
  EditorState,
  LinkData,
  QrMode,
  QrStyle,
  VcardData,
  WifiData,
} from '../qr/encoder';

export interface VaultEntry {
  id: string;
  label: string;
  subtitle: string;
  mode: QrMode;
  wifi: WifiData;
  link: LinkData;
  vcard: VcardData;
  surfaceTheme: CardTheme;
  qrStyle: QrStyle;
  cardFormat: CardFormat;
  cardDecor?: CardDecor;
  ecc: EccLevel;
  showPasswordOnCard: boolean;
  timer: AutoWipeTimer;
  customTimerValue?: number;
  customTimerUnit?: CustomTimerUnit;
  createdAt: number;
  expiresAt: number | null;
  singleScan: boolean;
}

interface BurnerVaultSchema extends DBSchema {
  cards: {
    key: string;
    value: VaultEntry;
  };
}

const DB_NAME = 'burnerqr-studio-vault';
const STORE_NAME = 'cards';
const DB_VERSION = 1;
const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_IMPORT_ENTRIES = 200;

const VALID_THEMES = new Set<CardTheme>([
  'bench-paper',
  'obsidian',
  'hospitality',
  'blueprint',
  'forest',
  'cobalt',
  'terracotta',
  'mint-lab',
  'ochre',
  'slate',
]);
const VALID_QR_STYLES = new Set<QrStyle>(['square', 'rounded', 'pixel', 'diamond', 'bars', 'leaf']);
const VALID_FORMATS = new Set<CardFormat>([
  'Standard Card',
  'Lock-Screen 9:16',
  'Print Cutout',
  'Square 1:1',
  'Wide Badge',
  'Table Tent',
]);
const VALID_DECORS = new Set<CardDecor>(['decorated', 'minimal']);
const VALID_ECC = new Set<EccLevel>(['L', 'M', 'Q', 'H']);
const VALID_TIMERS = new Set<AutoWipeTimer>(['Never', '1 Hour', '24 Hours', 'Single Scan', 'Custom']);
const VALID_UNITS = new Set<CustomTimerUnit>(['minutes', 'hours', 'days']);
const VALID_SECURITY = new Set<WifiData['security']>(['WPA2/WPA3', 'WEP', 'None']);

function generateEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `v-${crypto.randomUUID()}`;
  }
  return `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function clonePlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function computeExpiry(
  timer: AutoWipeTimer,
  createdAt: number,
  customValue = 30,
  customUnit: CustomTimerUnit = 'minutes'
): {
  expiresAt: number | null;
  singleScan: boolean;
} {
  if (timer === '1 Hour') {
    return { expiresAt: createdAt + 60 * 60 * 1000, singleScan: false };
  }
  if (timer === '24 Hours') {
    return { expiresAt: createdAt + 24 * 60 * 60 * 1000, singleScan: false };
  }
  if (timer === 'Custom') {
    const safeVal = Math.max(1, Math.min(999, Math.floor(Number(customValue) || 1)));
    const unitMs =
      customUnit === 'days'
        ? 24 * 60 * 60 * 1000
        : customUnit === 'hours'
          ? 60 * 60 * 1000
          : 60 * 1000;
    return { expiresAt: createdAt + safeVal * unitMs, singleScan: false };
  }
  if (timer === 'Single Scan') {
    return { expiresAt: null, singleScan: true };
  }
  return { expiresAt: null, singleScan: false };
}

function formatTimerLabel(state: EditorState): string {
  if (state.timer !== 'Custom') return state.timer;
  const safeVal = Math.max(1, Math.min(999, Math.floor(Number(state.customTimerValue) || 1)));
  const unitShort =
    state.customTimerUnit === 'days'
      ? 'd'
      : state.customTimerUnit === 'hours'
        ? 'h'
        : 'm';
  return `Custom (${safeVal}${unitShort})`;
}

function getEntryMeta(state: EditorState): { label: string; subtitle: string } {
  const timerLabel = formatTimerLabel(state);
  if (state.mode === 'wifi') {
    return {
      label: state.wifi.ssid.trim() || 'UNTITLED_NET',
      subtitle: `${state.wifi.security} • ECC-${state.ecc} • ${timerLabel}`,
    };
  }
  if (state.mode === 'link') {
    return {
      label: state.link.title.trim() || 'TEMP_DROP',
      subtitle: `BURNER LINK • ECC-${state.ecc} • ${timerLabel}`,
    };
  }
  return {
    label: state.vcard.name.trim() || 'Unnamed Contact',
    subtitle: `VCARD 3.0 • ECC-${state.ecc} • ${timerLabel}`,
  };
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

class VaultStore {
  entries = $state<VaultEntry[]>([]);
  now = $state<number>(Date.now());
  initialized = $state<boolean>(false);

  private dbPromise: Promise<IDBPDatabase<BurnerVaultSchema>> | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;

  private getDb(): Promise<IDBPDatabase<BurnerVaultSchema>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<BurnerVaultSchema>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        },
      });
    }
    return this.dbPromise;
  }

  async init(): Promise<void> {
    if (this.initialized || typeof indexedDB === 'undefined') {
      this.initialized = true;
      return;
    }

    try {
      const db = await this.getDb();
      const all = await db.getAll(STORE_NAME);
      const current = Date.now();
      const valid: VaultEntry[] = [];
      const expiredIds: string[] = [];

      for (const item of all) {
        if (item.expiresAt !== null && item.expiresAt <= current) {
          expiredIds.push(item.id);
        } else {
          valid.push(item);
        }
      }

      if (expiredIds.length > 0) {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        await Promise.all(expiredIds.map((id) => tx.store.delete(id)));
        await tx.done;
      }

      valid.sort((a, b) => b.createdAt - a.createdAt);
      this.entries = valid;
      this.now = current;
      this.initialized = true;

      if (this.timerId === null) {
        this.timerId = setInterval(() => {
          void this.tickAndPurgeExpired();
        }, 1000);
      }
    } catch {
      this.initialized = true;
    }
  }

  destroy(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private async tickAndPurgeExpired(): Promise<void> {
    const current = Date.now();
    this.now = current;

    const expired = this.entries.filter(
      (entry) => entry.expiresAt !== null && entry.expiresAt <= current
    );

    if (expired.length === 0) return;

    const expiredSet = new Set(expired.map((e) => e.id));
    this.entries = this.entries.filter((e) => !expiredSet.has(e.id));

    if (typeof indexedDB !== 'undefined') {
      try {
        const db = await this.getDb();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        await Promise.all(expired.map((e) => tx.store.delete(e.id)));
        await tx.done;
      } catch {
        // Ignore IDB cleanup error when storage is unavailable
      }
    }
  }

  async saveFromEditor(state: EditorState): Promise<VaultEntry> {
    const createdAt = Date.now();
    const safeCustomVal = Math.max(1, Math.min(999, Math.floor(Number(state.customTimerValue) || 1)));
    const { expiresAt, singleScan } = computeExpiry(
      state.timer,
      createdAt,
      safeCustomVal,
      state.customTimerUnit
    );
    const { label, subtitle } = getEntryMeta(state);

    const entry: VaultEntry = {
      id: generateEntryId(),
      label,
      subtitle,
      mode: state.mode,
      wifi: clonePlain(state.wifi),
      link: clonePlain(state.link),
      vcard: clonePlain(state.vcard),
      surfaceTheme: state.surfaceTheme,
      qrStyle: state.qrStyle,
      cardFormat: state.cardFormat,
      cardDecor: state.cardDecor,
      ecc: state.ecc,
      showPasswordOnCard: state.showPasswordOnCard,
      timer: state.timer,
      customTimerValue: safeCustomVal,
      customTimerUnit: state.customTimerUnit,
      createdAt,
      expiresAt,
      singleScan,
    };

    this.entries = [entry, ...this.entries];

    if (typeof indexedDB !== 'undefined') {
      try {
        const db = await this.getDb();
        await db.put(STORE_NAME, entry);
      } catch {
        // Keep in-memory entry if IDB is blocked
      }
    }

    return entry;
  }

  async purge(id: string): Promise<void> {
    this.entries = this.entries.filter((entry) => entry.id !== id);
    if (typeof indexedDB !== 'undefined') {
      try {
        const db = await this.getDb();
        await db.delete(STORE_NAME, id);
      } catch {
        // Ignore IDB delete error
      }
    }
  }

  async purgeAll(): Promise<void> {
    this.entries = [];
    if (typeof indexedDB !== 'undefined') {
      try {
        const db = await this.getDb();
        await db.clear(STORE_NAME);
      } catch {
        // Ignore IDB clear error
      }
    }
  }

  async loadEntry(id: string): Promise<VaultEntry | null> {
    const entry = this.entries.find((item) => item.id === id);
    if (!entry) return null;

    const snapshot = clonePlain(entry);
    snapshot.wifi = {
      ...snapshot.wifi,
      guestNote: snapshot.wifi.guestNote ?? '',
    };
    if (entry.singleScan) {
      await this.purge(id);
    }
    return snapshot;
  }

  getCountdown(entry: VaultEntry): string {
    if (entry.singleScan) return 'SINGLE SCAN';
    if (entry.expiresAt === null) return 'NEVER';
    return formatDuration(entry.expiresAt - this.now);
  }

  exportVaultJson(): string {
    const payload = {
      app: 'BurnerQR Studio',
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: clonePlain(this.entries),
    };
    return JSON.stringify(payload, null, 2);
  }

  async importVaultJson(rawText: string): Promise<{ imported: number; skippedExpired: number }> {
    if (new TextEncoder().encode(rawText).length > MAX_IMPORT_BYTES) {
      throw new Error('Vault backup file exceeds the 2 MB safety limit.');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error('Invalid JSON file.');
    }

    const rawEntries = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' &&
          parsed !== null &&
          Array.isArray((parsed as { entries?: unknown }).entries)
        ? (parsed as { entries: unknown[] }).entries
        : null;

    if (!rawEntries) {
      throw new Error('Unrecognized BurnerQR Vault backup format.');
    }

    const current = Date.now();
    let imported = 0;
    let skippedExpired = 0;
    const mergedMap = new Map<string, VaultEntry>(
      this.entries.map((item) => [item.id, item])
    );

    const toPersist: VaultEntry[] = [];

    for (const candidate of rawEntries.slice(0, MAX_IMPORT_ENTRIES)) {
      if (typeof candidate !== 'object' || candidate === null) continue;
      const item = candidate as Partial<VaultEntry>;
      if (
        typeof item.id !== 'string' ||
        item.id.trim().length === 0 ||
        typeof item.label !== 'string' ||
        (item.mode !== 'wifi' && item.mode !== 'link' && item.mode !== 'vcard') ||
        typeof item.wifi !== 'object' ||
        item.wifi === null ||
        typeof item.link !== 'object' ||
        item.link === null ||
        typeof item.vcard !== 'object' ||
        item.vcard === null
      ) {
        continue;
      }

      const expiresAt =
        typeof item.expiresAt === 'number' && Number.isFinite(item.expiresAt)
          ? item.expiresAt
          : null;
      if (expiresAt !== null && expiresAt <= current) {
        skippedExpired++;
        continue;
      }

      const safeTheme: CardTheme =
        item.surfaceTheme && VALID_THEMES.has(item.surfaceTheme)
          ? item.surfaceTheme
          : 'bench-paper';
      const safeQrStyle: QrStyle =
        item.qrStyle && VALID_QR_STYLES.has(item.qrStyle) ? item.qrStyle : 'square';
      const safeFormat: CardFormat =
        item.cardFormat && VALID_FORMATS.has(item.cardFormat)
          ? item.cardFormat
          : 'Standard Card';
      const safeDecor: CardDecor =
        item.cardDecor && VALID_DECORS.has(item.cardDecor) ? item.cardDecor : 'decorated';
      const safeEcc: EccLevel = item.ecc && VALID_ECC.has(item.ecc) ? item.ecc : 'H';
      const safeTimer: AutoWipeTimer =
        item.timer && VALID_TIMERS.has(item.timer) ? item.timer : '24 Hours';
      const safeUnit: CustomTimerUnit =
        item.customTimerUnit && VALID_UNITS.has(item.customTimerUnit)
          ? item.customTimerUnit
          : 'minutes';
      const safeSecurity: WifiData['security'] =
        item.wifi.security && VALID_SECURITY.has(item.wifi.security)
          ? item.wifi.security
          : 'WPA2/WPA3';
      const safeCustomVal = Math.max(
        1,
        Math.min(999, Math.floor(Number(item.customTimerValue) || 30))
      );

      const normalized: VaultEntry = {
        id: item.id.slice(0, 80),
        label: item.label.slice(0, 120),
        subtitle:
          typeof item.subtitle === 'string'
            ? item.subtitle.slice(0, 140)
            : item.mode.toUpperCase(),
        mode: item.mode,
        wifi: {
          ssid: String(item.wifi.ssid ?? '').slice(0, 128),
          password: String(item.wifi.password ?? '').slice(0, 256),
          security: safeSecurity,
          hidden: Boolean(item.wifi.hidden),
          guestNote: String(item.wifi.guestNote ?? '').slice(0, 64),
        },
        link: {
          title: String(item.link.title ?? '').slice(0, 120),
          payload: String(item.link.payload ?? '').slice(0, 2048),
        },
        vcard: {
          name: String(item.vcard.name ?? '').slice(0, 120),
          org: String(item.vcard.org ?? '').slice(0, 120),
          phone: String(item.vcard.phone ?? '').slice(0, 64),
          email: String(item.vcard.email ?? '').slice(0, 160),
        },
        surfaceTheme: safeTheme,
        qrStyle: safeQrStyle,
        cardFormat: safeFormat,
        cardDecor: safeDecor,
        ecc: safeEcc,
        showPasswordOnCard: Boolean(item.showPasswordOnCard),
        timer: safeTimer,
        customTimerValue: safeCustomVal,
        customTimerUnit: safeUnit,
        createdAt:
          typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
            ? item.createdAt
            : current,
        expiresAt,
        singleScan: Boolean(item.singleScan),
      };

      mergedMap.set(normalized.id, normalized);
      toPersist.push(normalized);
      imported++;
    }

    if (toPersist.length > 0) {
      this.entries = Array.from(mergedMap.values()).sort((a, b) => b.createdAt - a.createdAt);
      if (typeof indexedDB !== 'undefined') {
        try {
          const db = await this.getDb();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          await Promise.all(toPersist.map((entry) => tx.store.put(entry)));
          await tx.done;
        } catch {
          // Keep in-memory entries if IDB write fails
        }
      }
    }

    return { imported, skippedExpired };
  }
}

export const vaultStore = new VaultStore();

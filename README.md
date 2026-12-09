# BurnerQR Studio

A 100% client-side, offline-first Progressive Web App (PWA) for generating private Wi-Fi access cards, temporary burner link QR codes, and vCard contact cards directly in your browser.

## Key Features

- **Three Payload Modes:**
  - **Wi-Fi Access:** Supports WPA2/WPA3, WEP, Open (`nopass`), hidden networks, password strength readout, and an optional guest note (e.g., room number or checkout time).
  - **Burner Link / Text:** Encodes URLs or plain-text notes as static QR codes with zero tracking redirects.
  - **vCard 3.0 Contact:** Generates instant contact cards that save directly to mobile address books.
- **Card Styling & Formats:**
  - Ten physical card themes (**Bench Paper**, **Obsidian**, **Hospitality**, **Blueprint**, **Forest**, **Cobalt**, **Terracotta**, **Mint Lab**, **Ochre**, and **Slate**) with custom surface patterns and live WCAG 2.1 contrast verification.
  - Six QR module styles (**Square**, **Rounded**, **Pixel**, **Diamond**, **Bars**, **Leaf**) and four error correction levels (`L`, `M`, `Q`, `H`).
  - Six export formats: **Standard (4:5)**, **Lock-Screen (9:16)** with top clock safe-zone padding, **Print Cutout** with corner crop marks, **Square (1:1)**, **Wide Badge** (horizontal landscape), and **Table Tent** (with top fold crease).
- **Local Burner Vault (IndexedDB) & Cross-Device Backup:**
  - Save configurations locally with live `HH:MM:SS` countdown timers (`Never`, `1 Hour`, `24 Hours`, `Single Scan`, or `Custom` minutes/hours/days) and two-step `Purge All`.
  - Move saved cards privately between devices with offline **Export `.json`** / **Import `.json`** (zero cloud accounts; expired cards are skipped automatically on import).
- **Zero-Network Export & Sharing:**
  - High-DPI 3x PNG export, raw vector SVG download, `@media print` card sheet, one-tap clipboard copy, and native mobile Share Sheet support (`navigator.share`).
  - Self-hosted `Inter` and `JetBrains Mono` fonts plus Workbox `generateSW` precaching so the app works completely offline.

## Tech Stack

- **Framework:** Svelte 5 (Runes) + TypeScript (`strict: true`) + Vite
- **Styling:** Tailwind CSS v4
- **QR Engine:** `uqr`
- **Local Persistence:** `idb` (IndexedDB)
- **PWA:** `vite-plugin-pwa` (Workbox `generateSW`)

## Local Development

```bash
npm install
npm run dev
```

### Type Check, Tests & Production Build

```bash
npm run check
npm test
npm run build
npm run preview
```

## Privacy Guarantee

All QR generation, card rendering, PNG/SVG exports, and Vault storage run locally inside your browser. Zero analytics, zero cookies, and zero outbound network payloads.

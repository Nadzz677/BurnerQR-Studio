# BurnerQR Studio

A 100% client-side, offline-first Progressive Web App (PWA) for generating private Wi-Fi access cards, temporary burner link QR codes, and vCard 3.0 contact cards directly in your browser.

**Live App:** [burnerqr-studio.pages.dev](https://burnerqr-studio.pages.dev)

---

## Live Preview

![BurnerQR Studio Live Preview](./docs/preview.jpg)

*BurnerQR Studio workbench in dark mode featuring the Blueprint card theme, Leaf QR module style, vCard 3.0 contact layout, and live WCAG contrast verification.*

---

## Features

### Three Dedicated QR Modes
- **Wi-Fi Access:** Supports WPA2/WPA3, WEP, and Open (`nopass`) networks, hidden SSID toggle, live password strength indicator, built-in 20-character random passphrase generator, optional **Show Password on Card** toggle, and an optional guest note (such as a room number or checkout time).
- **Burner Link / Text:** Encodes URLs or plain-text notes into static QR codes with zero tracking redirects or URL shorteners.
- **vCard 3.0 Contact:** Generates instant contact cards with clean icon-labeled details (organization, phone, email) that save directly to mobile address books.

### Card Styling & Export Formats
- **10 Card Themes:** Bench Paper, Obsidian, Hospitality, Blueprint, Forest, Cobalt, Terracotta, Mint Lab, Ochre, and Slate, each with custom subtle background patterns and automatic WCAG 2.1 contrast verification.
- **6 QR Module Styles:** Square, Rounded, Pixel, Diamond, Bars, and Leaf, rendered cleanly at ECC-M (15% recovery).
- **6 Card Formats:**
  - `Standard (4:5)` for everyday digital sharing
  - `Lock-Screen (9:16)` with top clock safe-zone padding
  - `Print Cutout` with corner crop marks
  - `Square (1:1)` for compact cards and social avatars
  - `Wide Badge` horizontal two-column landscape layout
  - `Table Tent` with a top fold crease indicator
- **Card Visuals:** Switch between **Decorated** (corner brackets, scan target frame, and badges) and **Minimal** modes.

### Local Burner Vault & Cross-Device Backup
- **IndexedDB Persistence:** Save cards locally with live `HH:MM:SS` countdown timers (`Never`, `1 Hour`, `24 Hours`, `Single Scan`, or `Custom` minutes/hours/days).
- **Automatic Expiry Purge:** Expired cards are automatically wiped from local storage. Includes a two-step **Purge All** action for instant cleanup.
- **Offline `.json` Export & Import:** Move saved Vault entries privately between devices without cloud accounts or sign-ins. Expired entries are skipped automatically on import.

### High-DPI Export & Offline PWA
- **Multiple Export Options:** Download high-DPI 3x PNGs, raw vector SVGs, print physical sheets via `@media print`, copy details to clipboard, or share natively via mobile Share Sheet (`navigator.share`).
- **True Offline Execution:** Self-hosted `Inter` and `JetBrains Mono` fonts combined with Workbox `generateSW` precaching allow the app to install to your home screen and run with zero internet connection.

---

## Privacy & Trust

BurnerQR Studio is designed so sensitive Wi-Fi passphrases, private links, and contact details never leave your device:

- **100% Client-Side Execution:** Every QR matrix, SVG card, PNG canvas export, and IndexedDB entry is computed locally in your browser memory. Outbound network usage after initial load is **0 KB**.
- **Zero Tracking & Zero Accounts:** No cookies, no analytics scripts, no telemetry, and no cloud databases.
- **Strict Content Security Policy (CSP):** Served with `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `form-action 'none'`, `frame-ancestors 'none'`, and `X-Content-Type-Options: nosniff`.
- **Self-Hosted Assets Only:** Fonts and scripts are bundled locally inside the app package with zero external CDN requests at runtime.
- **Ephemeral by Design:** Use the Local Vault auto-wipe timers to ensure temporary credentials delete themselves automatically when no longer needed.

---

## Tech Stack

- **Framework:** Svelte 5 (Runes) + TypeScript (`strict: true`) + Vite 6
- **Styling:** Tailwind CSS v4
- **QR Engine:** `uqr` (custom SVG module rendering + WCAG 2.1 contrast calculation)
- **Local Storage:** `idb` (IndexedDB wrapper for the Local Vault)
- **Offline & PWA:** `vite-plugin-pwa` (Workbox `generateSW`)
- **Typography:** `@fontsource/inter` and `@fontsource/jetbrains-mono`
- **Testing:** Vitest + `svelte-check`

---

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

---

## Author

Built by [Nadzz677](https://github.com/Nadzz677). For questions or feedback, reach out at `nadzhaa254@gmail.com`.

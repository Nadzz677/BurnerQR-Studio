# BurnerQR Studio Security Audit & Hardening Report

## Architecture & Threat Model

BurnerQR Studio is a 100% client-side, offline-first Progressive Web App (PWA). There is no backend server, no user database, no analytics, and no external CDN or font requests at runtime.

### Primary Trust Boundaries
1. **User Input -> QR Payload / Exported SVG & PNG:** Special characters, control characters, or oversized inputs must never inject arbitrary QR/vCard fields, break XML escaping, or crash QR encoding.
2. **Untrusted Vault Backup Files (`.json`) -> Local IndexedDB & UI State:** Importing a tampered or oversized `.json` file must never inject invalid enum states, exhaust browser memory/storage, or cause runtime crashes.
3. **Browser Runtime & Hosting Surface (`burnerqr-studio.pages.dev`):** Strict HTTP security headers must enforce zero outbound third-party connections, prevent clickjacking/MIME sniffing, and lock down unused hardware APIs.

---

## Audit Findings & Mitigations

### 1. QR Capacity Overflow Crash (High - Reliability / DoS)
- **Finding:** Inputs exceeding QR Version 40 capacity (~1,273 bytes at `ECC-H` or ~2,953 bytes at `ECC-L`) caused `uqr`'s `encode()` to throw an unhandled exception inside reactive `$derived` state.
- **Mitigation (`src/lib/qr/encoder.ts`, `src/lib/components/CardPreview.svelte`):** `generateQrMatrix()` now gracefully steps down to `ECC-L` if the payload fits, or safely truncates and sets `overflow: true`, surfacing a clear warning banner instead of crashing.

### 2. Untrusted Vault `.json` Import Validation (Medium - Input Validation / Local DoS)
- **Finding:** `importVaultJson()` previously accepted arbitrary string values for `surfaceTheme`, `qrStyle`, `cardFormat`, `cardDecor`, `ecc`, `timer`, `customTimerUnit`, and `wifi.security`, and imposed no file-size or entry-count caps. A crafted `.json` file could crash `CardPreview.svelte` (`CARD_THEMES[unknown] === undefined`) or flood IndexedDB.
- **Mitigation (`src/lib/vault/vault.svelte.ts`):**
  - Enforced explicit `Set` allowlist checks for every enum field with safe defaults.
  - Added a `2 MB` maximum import size limit and a `200`-entry import cap.
  - Clamped string field lengths and `customTimerValue` (`1..999`) and verified `Number.isFinite` on timestamps.
  - Switched entry ID generation to `crypto.randomUUID()`.

### 3. vCard & Wi-Fi Control-Character / Line Injection (Medium - Payload Integrity)
- **Finding:** `buildVcardPayload()` did not strip CR/LF (`\r`, `\n`) from `phone` and `email`, allowing multi-line pastes to inject arbitrary vCard properties (`URL:`, `NOTE:`, `END:VCARD`).
- **Mitigation (`src/lib/qr/encoder.ts`):** Added `stripControlChars()` and `sanitizeVcardSingleLine()` to remove ASCII control characters and newlines from single-line fields while preserving proper ZXing Wi-Fi and vCard 3.0 escaping.

### 4. Elimination of `{@html}` DOM Injection Sink (Medium - XSS Defense-in-Depth)
- **Finding:** `CardPreview.svelte` used `{@html modulesSvg}` to render QR SVG modules. Although fed only from internal theme colors and booleans, `{@html}` is an unnecessary XSS sink.
- **Mitigation (`src/lib/qr/renderer.ts`, `src/lib/components/CardPreview.svelte`):** Replaced `{@html modulesSvg}` with `buildQrShapes()` returning typed SVG primitive descriptors rendered declaratively via Svelte `{#each}`. Added `sanitizeHexColor()` (`/^#[0-9a-fA-F]{6}$/`) for SVG string exports. There are now **zero `{@html}` blocks** in the codebase.

### 5. Restricted Browser Storage Safety & Dead Code Removal (Low - Hygiene)
- **Finding:** `localStorage` access in `App.svelte` and `QuickStartRibbon.svelte` was unguarded against `SecurityError` in strict private-browsing/iframe environments. `buildStandaloneQrSvg()` in `renderer.ts` was unused dead code.
- **Mitigation:** Wrapped all `localStorage` calls in `try / catch` and removed `buildStandaloneQrSvg()`.

### 6. Website HTTP Security Headers (High - Hosting Security)
- **Finding:** The Cloudflare Pages deployment previously served default headers without CSP, clickjacking protection, or permissions restrictions.
- **Mitigation (`public/_headers`):** Added strict security headers applied to `/*`:
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'; upgrade-insecure-requests`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(), usb=()`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `Cross-Origin-Opener-Policy: same-origin`

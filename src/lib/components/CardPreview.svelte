<script lang="ts">
  import {
    buildPayload,
    calculateContrastRatio,
    type EditorState,
    type QrMatrixResult,
  } from '../qr/encoder';
  import {
    CARD_THEMES,
    buildCardSvg,
    buildQrShapes,
    downloadCardPng,
    downloadSvg,
    getCardMetadata,
    renderCardPngBlob,
    type CardFieldIcon,
  } from '../qr/renderer';

  interface Props {
    editor: EditorState;
    matrix: QrMatrixResult;
    toastMessage: string | null;
    onDismissToast: () => void;
    onNotify: (msg: string) => void;
  }

  let { editor, matrix, toastMessage, onDismissToast, onNotify }: Props = $props();

  let exportingPng = $state(false);
  let sharingCard = $state(false);
  let showRawPayload = $state(false);
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined';

  const rawPayload = $derived(buildPayload(editor));

  const theme = $derived(CARD_THEMES[editor.surfaceTheme] ?? CARD_THEMES['bench-paper']);
  const meta = $derived(getCardMetadata(editor));
  const contrast = $derived(calculateContrastRatio(theme.fg, theme.bg));
  const qrShapes = $derived(buildQrShapes(matrix.data, editor.qrStyle));

  const isWallpaper = $derived(editor.cardFormat === 'Lock-Screen 9:16');
  const isCutout = $derived(editor.cardFormat === 'Print Cutout');
  const isSquare = $derived(editor.cardFormat === 'Square 1:1');
  const isWide = $derived(editor.cardFormat === 'Wide Badge');
  const isTent = $derived(editor.cardFormat === 'Table Tent');
  const isDecorated = $derived(editor.cardDecor === 'decorated');

  const cardThemeClass = $derived(`card-theme-${theme.id}`);
  const cardTextureClass = $derived(isDecorated ? `card-tex-${theme.id}` : '');

  async function handleDownloadPng() {
    if (exportingPng) return;
    exportingPng = true;
    try {
      const { width, height } = await downloadCardPng(editor, matrix, 3);
      onNotify(
        `PNG Card saved (${width}x${height} • ${theme.label.toUpperCase()}).`
      );
    } catch {
      onNotify('Unable to export PNG in this browser context.');
    } finally {
      exportingPng = false;
    }
  }

  function handleExportSvg() {
    const { svg } = buildCardSvg(editor, matrix);
    const slug = meta.primaryValue
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadSvg(svg, `burnerqr-${slug || 'card'}.svg`);
    onNotify(
      `Vector SVG exported (${matrix.size}x${matrix.size} modules • ECC-${editor.ecc}).`
    );
  }

  function handlePrintCard() {
    window.print();
  }

  function buildCopyText(): string {
    if (editor.mode === 'wifi') {
      const lines = [
        `SSID: ${editor.wifi.ssid.trim() || 'UNTITLED_NET'}`,
        editor.wifi.security === 'None'
          ? 'Security: Open (No Password)'
          : `Password: ${editor.wifi.password}`,
      ];
      if (editor.wifi.guestNote?.trim()) {
        lines.push(`Note: ${editor.wifi.guestNote.trim()}`);
      }
      return lines.join('\n');
    }
    if (editor.mode === 'link') {
      return editor.link.payload.trim() || 'https://burnerqr.local';
    }
    return [
      editor.vcard.name.trim(),
      editor.vcard.org.trim(),
      editor.vcard.phone.trim(),
      editor.vcard.email.trim(),
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function handleCopyDetails() {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      onNotify('Clipboard access is unavailable in this browser context.');
      return;
    }
    try {
      await navigator.clipboard.writeText(buildCopyText());
      onNotify('Copied card details to clipboard.');
    } catch {
      onNotify('Unable to copy to clipboard.');
    }
  }

  async function handleCopyRawPayload() {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      onNotify('Clipboard access is unavailable in this browser context.');
      return;
    }
    try {
      await navigator.clipboard.writeText(rawPayload);
      onNotify('Copied raw QR payload to clipboard.');
    } catch {
      onNotify('Unable to copy raw payload.');
    }
  }

  async function handleShareCard() {
    if (!canShareFiles || sharingCard) return;
    sharingCard = true;
    try {
      const { blob, filename } = await renderCardPngBlob(editor, matrix, 3);
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `BurnerQR: ${meta.primaryValue}`,
          text: buildCopyText(),
        });
      } else {
        await navigator.share({
          title: `BurnerQR: ${meta.primaryValue}`,
          files: [file],
        });
      }
      onNotify('Opened system share sheet.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      onNotify('Share canceled or unsupported on this device.');
    } finally {
      sharingCard = false;
    }
  }
</script>

<section
  id="preview-column"
  aria-label="Live Physical Card Preview and Export Studio"
  class="bg-transparent p-gutter-md lg:p-gutter-xl flex flex-col items-center justify-between gap-gutter-lg"
>
  <div class="no-print w-full max-w-md flex flex-col gap-2">
    <div class="flex items-center justify-between">
      <span class="font-mono text-mono-sm text-on-surface-variant uppercase">
        LIVE PREVIEW • 1:1 SCALE
      </span>
      <button
        type="button"
        aria-expanded={showRawPayload}
        onclick={() => (showRawPayload = !showRawPayload)}
        class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-surface-container border border-outline font-mono text-mono-sm text-on-surface-variant hover:text-on-surface hover:border-outline-variant tabular-nums transition-colors duration-state-change"
      >
        <span>{matrix.byteLength} BYTES</span>
        <span class="text-safety-orange">•</span>
        <span>{showRawPayload ? 'Hide Raw' : 'Inspect'}</span>
      </button>
    </div>

    {#if showRawPayload}
      <div class="rounded bg-surface-container border border-outline p-2.5 flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-mono-sm text-on-surface-variant uppercase">
            ENCODED QR PAYLOAD
          </span>
          <button
            type="button"
            onclick={handleCopyRawPayload}
            class="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline font-mono text-mono-sm text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
          >
            Copy Raw
          </button>
        </div>
        <pre class="font-mono text-mono-sm text-on-surface whitespace-pre-wrap break-all bg-surface-container-low border border-outline rounded-sm p-2 max-h-28 overflow-y-auto">{rawPayload}</pre>
      </div>
    {/if}
  </div>

  <div class="w-full max-w-md flex items-center justify-center my-auto">
    <div
      id="printable-card-sheet"
      class="relative w-full flex items-center justify-center {isCutout
        ? 'p-3 sm:p-5 border border-dashed border-on-surface-variant/60 bg-white/60 rounded-none'
        : ''}"
    >
      {#if isCutout}
        <span class="pointer-events-none absolute -top-2 left-5 h-3 w-px bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute top-5 -left-2 h-px w-3 bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute -top-2 right-5 h-3 w-px bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute top-5 -right-2 h-px w-3 bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute -bottom-2 left-5 h-3 w-px bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute bottom-5 -left-2 h-px w-3 bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute -bottom-2 right-5 h-3 w-px bg-on-surface-variant" aria-hidden="true"></span>
        <span class="pointer-events-none absolute bottom-5 -right-2 h-px w-3 bg-on-surface-variant" aria-hidden="true"></span>
      {/if}

      <article
        class="card-surface {cardThemeClass} {cardTextureClass} relative w-full overflow-hidden {isWallpaper
          ? 'max-w-[330px] sm:max-w-[350px]'
          : isWide
            ? 'max-w-lg'
            : isSquare
              ? 'max-w-[400px]'
              : 'max-w-md'} rounded-md border p-5 sm:p-gutter-lg flex flex-col gap-gutter-md transition-colors duration-state-change"
      >
        {#if isDecorated && editor.surfaceTheme === 'obsidian'}
          <span class="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-safety-orange" aria-hidden="true"></span>
        {/if}
        {#if isDecorated && editor.surfaceTheme === 'hospitality'}
          <span class="pointer-events-none absolute inset-2 rounded border border-current/20" aria-hidden="true"></span>
        {/if}

        <span
          class="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t border-l border-current opacity-45"
          aria-hidden="true"
        ></span>
        <span
          class="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t border-r border-current opacity-45"
          aria-hidden="true"
        ></span>
        <span
          class="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b border-l border-current opacity-45"
          aria-hidden="true"
        ></span>
        <span
          class="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b border-r border-current opacity-45"
          aria-hidden="true"
        ></span>

        {#if isWallpaper}
          <div class="pt-10 pb-3 border-b border-dashed border-current/25 text-center">
            <span class="font-mono text-mono-sm tracking-widest opacity-55 uppercase">
              LOCK-SCREEN SAFE ZONE
            </span>
          </div>
        {:else if isTent}
          <div class="pt-3 pb-3 border-b border-dashed border-current/30 text-center">
            <span class="font-mono text-mono-sm tracking-widest opacity-60 uppercase">
              FOLD LINE (TABLE TENT)
            </span>
          </div>
        {/if}

        <header class="flex items-center justify-between gap-2 border-b border-current/20 pb-3 pt-1">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="w-2 h-2 rounded-full bg-safety-orange shrink-0" aria-hidden="true"></span>
            {#if isDecorated}
              {#if editor.mode === 'wifi'}
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0 opacity-85" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                  <path d="M2.2 6.2a8 8 0 0 1 11.6 0" />
                  <path d="M4.6 8.8a4.7 4.7 0 0 1 6.8 0" />
                  <circle cx="8" cy="11.8" r="1" fill="currentColor" stroke="none" />
                </svg>
              {:else if editor.mode === 'link'}
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0 opacity-85" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                  <path d="M6.2 9.8 9.8 6.2" />
                  <path d="M7.6 4.4 9 3a2.6 2.6 0 0 1 3.7 3.7l-1.4 1.4" />
                  <path d="M8.4 11.6 7 13a2.6 2.6 0 0 1-3.7-3.7l1.4-1.4" />
                </svg>
              {:else}
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0 opacity-85" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                  <circle cx="8" cy="5.5" r="2.3" />
                  <path d="M3.5 13a4.5 4.5 0 0 1 9 0" />
                </svg>
              {/if}
            {/if}
            <span class="font-label text-label-sm tracking-widest uppercase truncate">
              {meta.kicker}
            </span>
          </div>
          <span
            class="font-mono text-mono-sm shrink-0 {isDecorated
              ? 'px-2 py-0.5 rounded-sm border border-current/25 bg-current/[0.07] opacity-90'
              : 'opacity-75'}"
          >
            {meta.badge}
          </span>
        </header>

        <div class="{isWide ? 'grid grid-cols-1 sm:grid-cols-[auto_1fr] items-center gap-6 pt-1' : 'flex flex-col gap-gutter-md'}">
          <div class="flex flex-col items-center justify-center {isWide ? 'py-1' : 'py-2'} gap-1.5">
            {#if isDecorated}
              <span class="font-mono text-[9px] tracking-[0.2em] opacity-55 uppercase">
                SCAN TARGET
              </span>
            {/if}
            <div class="relative">
              {#if isDecorated}
                <span class="pointer-events-none absolute -top-1.5 -left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-safety-orange" aria-hidden="true"></span>
                <span class="pointer-events-none absolute -top-1.5 -right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-safety-orange" aria-hidden="true"></span>
                <span class="pointer-events-none absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-safety-orange" aria-hidden="true"></span>
                <span class="pointer-events-none absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-safety-orange" aria-hidden="true"></span>
              {/if}
              <div class="card-qr-frame p-3 rounded-sm border">
                <svg
                  viewBox={`0 0 ${matrix.size} ${matrix.size}`}
                  class="{isWide ? 'w-36 h-36 sm:w-40 sm:h-40' : isSquare ? 'w-40 h-40 sm:w-44 sm:h-44' : 'w-44 h-44 sm:w-52 sm:h-52'} block"
                  shape-rendering={editor.qrStyle === 'square' ? 'crispEdges' : 'geometricPrecision'}
                  role="img"
                  aria-label={`Generated QR code for ${meta.primaryValue}`}
                >
                  {#each qrShapes as shape}
                    {#if shape.type === 'circle'}
                      <circle cx={shape.cx} cy={shape.cy} r={shape.r} fill={theme.fg} />
                    {:else if shape.type === 'polygon'}
                      <polygon points={shape.points} fill={theme.fg} />
                    {:else if shape.type === 'path'}
                      <path d={shape.d} fill={theme.fg} />
                    {:else}
                      <rect
                        x={shape.x}
                        y={shape.y}
                        width={shape.width}
                        height={shape.height}
                        rx={shape.rx}
                        fill={theme.fg}
                      />
                    {/if}
                  {/each}
                </svg>
              </div>
            </div>
          </div>

          <div class="{isWide ? 'pt-0 border-t-0' : 'border-t border-current/20 pt-3.5'} pb-1 flex flex-col gap-3.5 min-w-0">
          {#snippet fieldIcon(icon: CardFieldIcon)}
            {#if icon === 'user'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                <circle cx="8" cy="5.5" r="2.5" />
                <path d="M3 13.5a5 5 0 0 1 10 0" />
              </svg>
            {:else if icon === 'building'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="2" width="10" height="12" rx="1" />
                <path d="M6 5h1M9 5h1M6 8h1M9 8h1M6.8 14v-2.5h2.4V14" />
              </svg>
            {:else if icon === 'phone'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3.2 2.5h2.6l1 2.8-1.6 1.1a7.5 7.5 0 0 0 3.4 3.4l1.1-1.6 2.8 1v2.6a1.2 1.2 0 0 1-1.2 1.2A9.2 9.2 0 0 1 2 3.7a1.2 1.2 0 0 1 1.2-1.2Z" />
              </svg>
            {:else if icon === 'mail'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="3.2" width="12" height="9.6" rx="1.2" />
                <path d="M2.5 4 8 8.5 13.5 4" />
              </svg>
            {:else if icon === 'wifi'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                <path d="M2.2 6.2a8 8 0 0 1 11.6 0" />
                <path d="M4.6 8.8a4.7 4.7 0 0 1 6.8 0" />
                <circle cx="8" cy="11.8" r="1" fill="currentColor" stroke="none" />
              </svg>
            {:else if icon === 'lock'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" aria-hidden="true">
                <rect x="3" y="7" width="10" height="7" rx="1.2" />
                <path d="M5 7V5a3 3 0 0 1 6 0v2" />
              </svg>
            {:else if icon === 'link'}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" aria-hidden="true">
                <path d="M6.2 9.8 9.8 6.2" />
                <path d="M7.6 4.4 9 3a2.6 2.6 0 0 1 3.7 3.7l-1.4 1.4" />
                <path d="M8.4 11.6 7 13a2.6 2.6 0 0 1-3.7-3.7l1.4-1.4" />
              </svg>
            {:else}
              <svg viewBox="0 0 16 16" class="w-4 h-4 shrink-0 card-muted-text" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" aria-hidden="true">
                <path d="M2.5 2.5h5.2l5.8 5.8-5.2 5.2-5.8-5.8Z" />
                <circle cx="5.8" cy="5.8" r="0.9" fill="currentColor" stroke="none" />
              </svg>
            {/if}
          {/snippet}

          <div class="flex flex-col gap-1">
            <span class="card-muted-text font-label text-[10.5px] font-semibold tracking-wider uppercase">
              {meta.primaryLabel}
            </span>
            <div class="flex items-start gap-2">
              <span class="mt-1 shrink-0">{@render fieldIcon(meta.primaryIcon)}</span>
              <span class="font-headline text-[21px] leading-snug font-bold tracking-tight break-words min-w-0">
                {meta.primaryValue}
              </span>
            </div>
          </div>

          <div class="flex items-start justify-between gap-gutter-sm">
            <div class="flex flex-col gap-1.5 min-w-0">
              <span class="card-muted-text font-label text-[10.5px] font-semibold tracking-wider uppercase">
                {meta.secondaryLabel}
              </span>
              {#each meta.secondaryItems as item}
                <div class="flex items-start gap-2 min-w-0">
                  <span class="mt-0.5 shrink-0">{@render fieldIcon(item.icon)}</span>
                  <span class="font-mono text-[14px] leading-snug font-medium tabular-nums break-words min-w-0">
                    {item.text}
                  </span>
                </div>
              {/each}
            </div>
            <span
              class="font-mono text-mono-sm shrink-0 mt-4 {isDecorated
                ? 'px-2 py-0.5 rounded-sm border border-current/25 bg-current/[0.07] opacity-90'
                : 'opacity-70'}"
            >
              ECC-{editor.ecc}
            </span>
          </div>

          <p class="card-muted-text font-body text-body-sm pt-2.5 border-t border-current/15">
            {meta.helperCopy}
          </p>
        </div>
        </div>
      </article>
    </div>
  </div>

  <div class="no-print w-full max-w-md flex flex-col gap-gutter-sm">
    <div
      class="flex items-center justify-between px-3 py-2 rounded bg-surface-container border border-outline"
    >
      <div class="flex items-center gap-gutter-xs">
        <svg
          viewBox="0 0 20 20"
          class="w-4 h-4 text-verified-green shrink-0"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.7-9.3a.75.75 0 0 0-1.1-1.02L9.2 11.35 7.4 9.55a.75.75 0 0 0-1.06 1.06l2.35 2.35a.75.75 0 0 0 1.08-.02l3.93-4.24Z"
            clip-rule="evenodd"
          />
        </svg>
        <span class="font-mono text-mono-sm text-on-surface">
          {#if matrix.overflow}
            Payload Truncated • Exceeds QR Max Capacity
          {:else if !contrast.scannable}
            Low Contrast Warning
          {:else}
            {theme.statusLabel}
          {/if}
        </span>
      </div>
      <span class="font-mono text-mono-sm text-on-surface-variant tabular-nums">
        {contrast.formatted}
      </span>
    </div>

    <div class="flex flex-col gap-gutter-sm">
      <button
        type="button"
        disabled={exportingPng}
        onclick={handleDownloadPng}
        class="rainbow-glow-pill group w-full inline-flex items-center justify-center gap-gutter-sm px-6 py-3.5 rounded-full bg-[#141518]/90 backdrop-blur-md text-[#F6F5F2] font-label text-label-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-transform duration-150"
      >
        <svg viewBox="0 0 20 20" class="relative w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
          <path d="M10 3.5V12.5M10 12.5L6.5 9M10 12.5L13.5 9" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M4 15.5H16" stroke-linecap="round" />
        </svg>
        <span class="relative">{exportingPng ? 'Rendering PNG...' : 'Download PNG'}</span>
      </button>

      <div class="grid grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onclick={handleExportSvg}
          class="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full bg-surface-container/65 backdrop-blur-md text-on-surface border border-outline-variant/85 font-label text-label-md shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 hover:bg-surface-container/85 hover:border-safety-orange/45 hover:shadow-[0_6px_20px_-4px_rgba(232,76,20,0.22),inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-all duration-150"
        >
          <svg viewBox="0 0 20 20" class="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M7 6L3 10L7 14M13 6L17 10L13 14" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>Export SVG</span>
        </button>

        <button
          type="button"
          onclick={handlePrintCard}
          class="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full bg-surface-container/65 backdrop-blur-md text-on-surface border border-outline-variant/85 font-label text-label-md shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 hover:bg-surface-container/85 hover:border-safety-orange/45 hover:shadow-[0_6px_20px_-4px_rgba(232,76,20,0.22),inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-all duration-150"
        >
          <svg viewBox="0 0 20 20" class="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M6 7V3.5h8V7M5 13.5H3.5v-5A1.5 1.5 0 0 1 5 7h10a1.5 1.5 0 0 1 1.5 1.5v5H15" stroke-linejoin="round" />
            <rect x="6" y="11.5" width="8" height="5" />
          </svg>
          <span>Print Card</span>
        </button>

        <button
          type="button"
          onclick={handleCopyDetails}
          class="{canShareFiles ? '' : 'col-span-2'} inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full bg-surface-container/65 backdrop-blur-md text-on-surface border border-outline-variant/85 font-label text-label-md shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 hover:bg-surface-container/85 hover:border-safety-orange/45 hover:shadow-[0_6px_20px_-4px_rgba(232,76,20,0.22),inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-all duration-150"
        >
          <svg viewBox="0 0 20 20" class="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <rect x="7" y="7" width="9" height="10" rx="1.2" />
            <path d="M4.5 13H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v.5" stroke-linecap="round" />
          </svg>
          <span>Copy Details</span>
        </button>

        {#if canShareFiles}
          <button
            type="button"
            disabled={sharingCard}
            onclick={handleShareCard}
            class="inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-full bg-surface-container/65 backdrop-blur-md text-on-surface border border-outline-variant/85 font-label text-label-md shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 hover:bg-surface-container/85 hover:border-safety-orange/45 hover:shadow-[0_6px_20px_-4px_rgba(232,76,20,0.22),inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-all duration-150"
          >
            <svg viewBox="0 0 20 20" class="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <circle cx="14.5" cy="5" r="2" />
              <circle cx="5.5" cy="10" r="2" />
              <circle cx="14.5" cy="15" r="2" />
              <path d="M7.3 9.1L12.7 5.9M7.3 10.9L12.7 14.1" stroke-linecap="round" />
            </svg>
            <span>{sharingCard ? 'Sharing...' : 'Share Card'}</span>
          </button>
        {/if}
      </div>
    </div>

    {#if toastMessage}
      <div
        role="status"
        aria-live="polite"
        class="px-3 py-2 rounded bg-surface-container border border-safety-orange/60 font-mono text-mono-sm text-on-surface flex items-center justify-between gap-gutter-sm"
      >
        <span>{toastMessage}</span>
        <button
          type="button"
          aria-label="Dismiss status"
          onclick={onDismissToast}
          class="text-on-surface-variant hover:text-on-surface"
        >
          <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M4 4L12 12M12 4L4 12" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    {/if}
  </div>
</section>

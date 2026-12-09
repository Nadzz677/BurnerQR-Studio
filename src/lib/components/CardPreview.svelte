<script lang="ts">
  import {
    calculateContrastRatio,
    type EditorState,
    type QrMatrixResult,
  } from '../qr/encoder';
  import {
    CARD_THEMES,
    buildCardSvg,
    downloadCardPng,
    downloadSvg,
    getCardMetadata,
    renderQrModulesSvg,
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

  const theme = $derived(CARD_THEMES[editor.surfaceTheme]);
  const meta = $derived(getCardMetadata(editor));
  const contrast = $derived(calculateContrastRatio(theme.fg, theme.bg));
  const modulesSvg = $derived(
    renderQrModulesSvg(matrix.data, editor.qrStyle, theme.fg)
  );

  const cardSurfaceClasses = $derived.by(() => {
    if (editor.surfaceTheme === 'obsidian') {
      return 'bg-obsidian-card text-on-obsidian-card border-outline-variant';
    }
    if (editor.surfaceTheme === 'hospitality') {
      return 'bg-hospitality-linen text-on-hospitality-linen border-outline-variant';
    }
    if (editor.surfaceTheme === 'blueprint') {
      return 'bg-blueprint-navy text-on-blueprint-navy border-[#324863]';
    }
    return 'bg-paper-light text-on-paper-light border-outline-variant';
  });

  const qrFrameClasses = $derived.by(() => {
    if (editor.surfaceTheme === 'obsidian') {
      return 'bg-obsidian-card border-white/25';
    }
    if (editor.surfaceTheme === 'hospitality') {
      return 'bg-hospitality-linen border-outline';
    }
    if (editor.surfaceTheme === 'blueprint') {
      return 'bg-blueprint-navy border-on-blueprint-navy/25';
    }
    return 'bg-paper-light border-outline';
  });

  const isWallpaper = $derived(editor.cardFormat === 'Lock-Screen 9:16');
  const isCutout = $derived(editor.cardFormat === 'Print Cutout');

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
</script>

<section
  id="preview-column"
  aria-label="Live Physical Card Preview and Export Studio"
  class="workbench-dot-grid bg-surface p-gutter-md lg:p-gutter-xl flex flex-col items-center justify-between gap-gutter-lg"
>
  <div class="no-print w-full max-w-md flex items-center justify-between">
    <span class="font-mono text-mono-sm text-on-surface-variant uppercase">
      LIVE PREVIEW • 1:1 SCALE
    </span>
    <span class="font-mono text-mono-sm text-on-surface-variant tabular-nums">
      {matrix.byteLength} BYTES
    </span>
  </div>

  <div class="w-full max-w-md flex items-center justify-center my-auto">
    <div
      id="printable-card-sheet"
      class="relative w-full flex items-center justify-center {isCutout
        ? 'p-5 border border-dashed border-on-surface-variant/60 bg-white/60 rounded-none'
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
        class="relative w-full {isWallpaper ? 'max-w-[310px]' : 'max-w-sm'} rounded-md border p-gutter-lg flex flex-col gap-gutter-md transition-colors duration-state-change {cardSurfaceClasses}"
      >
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
        {/if}

        <header class="flex items-center justify-between border-b border-current/20 pb-3 pt-1">
          <div class="flex items-center gap-gutter-xs">
            <span class="w-2 h-2 rounded-full bg-safety-orange shrink-0" aria-hidden="true"></span>
            <span class="font-label text-label-sm tracking-widest uppercase">
              {meta.kicker}
            </span>
          </div>
          <span class="font-mono text-mono-sm opacity-75">{meta.badge}</span>
        </header>

        <div class="flex items-center justify-center py-2">
          <div class="p-3 rounded-sm border {qrFrameClasses}">
            <svg
              viewBox={`0 0 ${matrix.size} ${matrix.size}`}
              class="w-48 h-48 block"
              shape-rendering={editor.qrStyle === 'square' ? 'crispEdges' : 'geometricPrecision'}
              role="img"
              aria-label={`Generated QR code for ${meta.primaryValue}`}
            >
              {@html modulesSvg}
            </svg>
          </div>
        </div>

        <div class="border-t border-current/20 pt-3 pb-1 flex flex-col gap-2">
          <div class="flex flex-col">
            <span class="font-label text-label-sm opacity-75 uppercase">
              {meta.primaryLabel}
            </span>
            <span class="font-headline text-headline-lg tracking-tight break-all">
              {meta.primaryValue}
            </span>
          </div>

          <div class="flex items-center justify-between gap-gutter-sm">
            <div class="flex flex-col min-w-0">
              <span class="font-label text-label-sm opacity-75 uppercase">
                {meta.secondaryLabel}
              </span>
              <span class="font-mono text-mono-md tabular-nums truncate">
                {meta.secondaryValue}
              </span>
            </div>
            <span class="font-mono text-mono-sm opacity-70 shrink-0">
              ECC-{editor.ecc}
            </span>
          </div>

          <p class="font-body text-body-sm opacity-75 pt-2 border-t border-current/15">
            {meta.helperCopy}
          </p>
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
          {contrast.scannable ? theme.statusLabel : 'Low Contrast Warning'}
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
        class="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-safety-orange text-on-safety-orange font-label text-label-md hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange focus-visible:ring-offset-2 focus-visible:ring-offset-surface transition-opacity duration-state-change"
      >
        <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M10 3.5V12.5M10 12.5L6.5 9M10 12.5L13.5 9" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M4 15.5H16" stroke-linecap="round" />
        </svg>
        <span>{exportingPng ? 'Rendering PNG...' : 'Download PNG'}</span>
      </button>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
        <button
          type="button"
          onclick={handleExportSvg}
          class="inline-flex items-center justify-center gap-gutter-xs px-3 py-2.5 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
        >
          <svg viewBox="0 0 20 20" class="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M7 6L3 10L7 14M13 6L17 10L13 14" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>Export SVG</span>
        </button>

        <button
          type="button"
          onclick={handlePrintCard}
          class="inline-flex items-center justify-center gap-gutter-xs px-3 py-2.5 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
        >
          <svg viewBox="0 0 20 20" class="w-4 h-4 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M6 7V3.5h8V7M5 13.5H3.5v-5A1.5 1.5 0 0 1 5 7h10a1.5 1.5 0 0 1 1.5 1.5v5H15" stroke-linejoin="round" />
            <rect x="6" y="11.5" width="8" height="5" />
          </svg>
          <span>Print Card</span>
        </button>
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

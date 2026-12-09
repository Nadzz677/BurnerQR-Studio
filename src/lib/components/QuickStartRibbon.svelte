<script lang="ts">
  const STORAGE_KEY = 'burnerqr-guide-collapsed';

  let collapsed = $state(false);

  try {
    if (typeof localStorage !== 'undefined') {
      collapsed = localStorage.getItem(STORAGE_KEY) === 'true';
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }

  function toggleGuide() {
    collapsed = !collapsed;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, collapsed ? 'true' : 'false');
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }
</script>

<section
  aria-labelledby="quick-start-heading"
  class="no-print border-b border-outline bg-surface-container px-gutter-md lg:px-gutter-xl py-3.5 sm:py-5"
>
  <div class="flex flex-col gap-gutter-md">
    <div class="flex items-center justify-between gap-gutter-sm">
      <div class="flex flex-wrap items-center gap-gutter-sm">
        <div class="flex items-center gap-gutter-xs">
          <span class="w-2 h-2 rounded-full bg-safety-orange shrink-0" aria-hidden="true"></span>
          <span class="font-mono text-mono-sm text-on-surface uppercase">HOW IT WORKS</span>
        </div>
        <span class="text-outline-variant hidden sm:inline" aria-hidden="true">/</span>
        <h2 id="quick-start-heading" class="font-headline text-title-md text-on-surface">
          3-Step Quick Start
        </h2>
      </div>

      <button
        type="button"
        aria-expanded={!collapsed}
        aria-controls="quick-start-body"
        onclick={toggleGuide}
        class="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline font-label text-label-sm text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
      >
        <span>{collapsed ? 'Show Guide' : 'Hide Guide'}</span>
        <svg
          viewBox="0 0 20 20"
          class="w-3.5 h-3.5 text-on-surface-variant transition-transform duration-state-change {collapsed ? 'rotate-180' : ''}"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <path d="M5.5 12L10 7.5L14.5 12" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    {#if !collapsed}
      <div
        id="quick-start-body"
        class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md md:gap-0 md:divide-x md:divide-outline pt-gutter-sm border-t border-outline"
      >
        <div class="flex flex-col gap-1 md:pr-8">
          <div class="flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-safety-orange shrink-0" aria-hidden="true"></span>
            <span class="font-mono text-mono-sm text-on-surface font-semibold">
              01 Select a Mode
            </span>
          </div>
          <p class="font-body text-body-sm text-on-surface-variant text-balance">
            Choose Wi-Fi Access, a temporary Burner Link, or a digital vCard Contact.
          </p>
        </div>

        <div class="flex flex-col gap-1 md:px-8">
          <div class="flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-safety-orange shrink-0" aria-hidden="true"></span>
            <span class="font-mono text-mono-sm text-on-surface font-semibold">
              02 Style &amp; Set Auto-Wipe
            </span>
          </div>
          <p class="font-body text-body-sm text-on-surface-variant text-balance">
            Pick a card theme, choose dot shape, and set a local Vault timer.
          </p>
        </div>

        <div class="flex flex-col gap-1 md:pl-8">
          <div class="flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-safety-orange shrink-0" aria-hidden="true"></span>
            <span class="font-mono text-mono-sm text-on-surface font-semibold">
              03 Verify &amp; Export
            </span>
          </div>
          <p class="font-body text-body-sm text-on-surface-variant text-balance">
            Check the live contrast badge, then save a PNG, vector SVG, or print card.
          </p>
        </div>
      </div>
    {/if}
  </div>
</section>

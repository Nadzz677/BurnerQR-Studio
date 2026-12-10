<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    vaultCount: number;
    theme: 'light' | 'dark';
    onOpenVault: () => void;
    onToggleTheme: () => void;
  }

  let { vaultCount, theme, onOpenVault, onToggleTheme }: Props = $props();

  let isOnline = $state(typeof navigator !== 'undefined' ? navigator.onLine : true);

  onMount(() => {
    const handleOnline = () => {
      isOnline = true;
    };
    const handleOffline = () => {
      isOnline = false;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  });
</script>

<header
  class="no-print min-h-14 shrink-0 border-b border-outline bg-surface-container px-3 sm:px-gutter-md lg:px-gutter-lg py-2 flex items-center justify-between gap-2 sm:gap-gutter-md"
>
  <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
    <div
      class="w-8 h-8 sm:w-9 sm:h-9 rounded bg-obsidian-dark border border-outline-variant/60 flex items-center justify-center shrink-0 shadow-sm"
      aria-hidden="true"
    >
      <svg viewBox="0 0 20 20" class="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="none">
        <path
          d="M3 7V3H7M13 3H17V7M17 13V17H13M7 17H3V13"
          stroke="#F6F5F2"
          stroke-width="2"
          stroke-linecap="square"
        />
        <rect x="8" y="8" width="4" height="4" fill="#E84C14" />
      </svg>
    </div>
    <div class="flex flex-col gap-0.5">
      <div class="flex items-center gap-1.5 sm:gap-2">
        <span class="font-headline text-[18px] sm:text-[21px] font-extrabold tracking-tight leading-none text-on-surface">
          Burner<span class="text-safety-orange">QR</span>
        </span>
        <span
          class="font-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] px-1.5 py-0.5 rounded-sm bg-safety-orange/12 border border-safety-orange/40 text-safety-orange uppercase leading-none"
        >
          STUDIO
        </span>
      </div>
      <span class="hidden sm:block font-body text-[11.5px] leading-tight text-on-surface-variant">
        Offline Wi-Fi &amp; Ephemeral QR Workbench
      </span>
    </div>
  </div>

  <div class="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
    <div
      class="flex items-center gap-gutter-xs px-2 sm:px-3 py-1 rounded-full bg-surface-container-low border border-outline"
      title={isOnline ? 'Local runtime active, zero data sent' : 'Running offline from local cache'}
    >
      <span class="w-1.5 h-1.5 rounded-full bg-verified-green shrink-0" aria-hidden="true"></span>
      <span class="sm:hidden font-mono text-mono-sm text-on-surface-variant tabular-nums">
        0 KB
      </span>
      <span class="hidden sm:inline font-mono text-mono-sm text-on-surface-variant tabular-nums">
        {isOnline ? 'Offline Ready • 0 KB Sent' : 'Offline Mode • 0 KB Sent'}
      </span>
    </div>

    <button
      type="button"
      onclick={onToggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light workbench' : 'Switch to dark workbench'}
      title={theme === 'dark' ? 'Light workbench' : 'Dark workbench'}
      class="inline-flex items-center justify-center w-8 h-8 rounded bg-surface-container-low text-on-surface-variant border border-outline-variant hover:text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
    >
      {#if theme === 'dark'}
        <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 2.5V4.2M10 15.8V17.5M2.5 10H4.2M15.8 10H17.5M4.7 4.7L5.9 5.9M14.1 14.1L15.3 15.3M15.3 4.7L14.1 5.9M5.9 14.1L4.7 15.3" stroke-linecap="round" />
        </svg>
      {:else}
        <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M15.5 12.2A6 6 0 0 1 7.8 4.5a6.5 6.5 0 1 0 7.7 7.7Z" stroke-linejoin="round" />
        </svg>
      {/if}
    </button>

    <button
      type="button"
      onclick={onOpenVault}
      class="inline-flex items-center justify-center gap-gutter-xs px-3 py-1.5 rounded bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
    >
      <svg
        viewBox="0 0 20 20"
        class="w-4 h-4 text-on-surface-variant shrink-0"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="14" height="3.5" rx="0.8" />
        <path d="M4.5 7.5V16a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V7.5" />
        <path d="M8 11h4" stroke-linecap="round" />
      </svg>
      <span class="tabular-nums">Vault ({vaultCount})</span>
    </button>
  </div>
</header>

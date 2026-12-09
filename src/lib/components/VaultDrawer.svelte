<script lang="ts">
  import type { VaultEntry } from '../vault/vault.svelte';

  interface Props {
    open: boolean;
    entries: VaultEntry[];
    getCountdown: (entry: VaultEntry) => string;
    onClose: () => void;
    onLoad: (id: string) => void;
    onPurge: (id: string) => void;
    onPurgeAll: () => void;
    onExportVault: () => void;
    onImportVault: (rawText: string) => Promise<void>;
  }

  let {
    open,
    entries,
    getCountdown,
    onClose,
    onLoad,
    onPurge,
    onPurgeAll,
    onExportVault,
    onImportVault,
  }: Props = $props();
  let confirmingPurgeAll = $state(false);
  let fileInputEl = $state<HTMLInputElement | null>(null);

  async function handleFileSelected(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportVault(text);
    } finally {
      input.value = '';
    }
  }

  $effect(() => {
    if (!open || entries.length === 0) {
      confirmingPurgeAll = false;
    }
  });

  function handleWindowKeydown(event: KeyboardEvent) {
    if (open && event.key === 'Escape') {
      onClose();
    }
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if open}
  <div
    role="presentation"
    onclick={handleBackdropClick}
    class="no-print fixed inset-0 vault-backdrop-bg z-40 flex justify-end"
  >
    <aside
      aria-label="Burner Vault"
      class="w-full max-w-md bg-surface-container border-l border-outline p-gutter-md sm:p-gutter-lg pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-gutter-md h-dvh"
    >
      <header class="flex items-center justify-between border-b border-outline pb-3">
        <div class="flex items-center gap-gutter-sm">
          <span class="w-2 h-2 rounded-full bg-safety-orange" aria-hidden="true"></span>
          <h2 class="font-headline text-headline-md text-on-surface">Burner Vault</h2>
        </div>
        <button
          type="button"
          aria-label="Close Burner Vault"
          onclick={onClose}
          class="inline-flex items-center justify-center w-8 h-8 rounded bg-surface-container-low text-on-surface-variant border border-outline hover:text-on-surface transition-colors duration-state-change"
        >
          <svg viewBox="0 0 16 16" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M4 4L12 12M12 4L4 12" stroke-linecap="round" />
          </svg>
        </button>
      </header>

      <div class="flex items-center justify-between gap-2">
        <p class="font-body text-body-sm text-on-surface-variant">
          Stored strictly in local device IndexedDB storage. Entries auto-purge when their
          self-destruct timer expires.
        </p>
        {#if entries.length > 0}
          <button
            type="button"
            onclick={() => {
              if (confirmingPurgeAll) {
                confirmingPurgeAll = false;
                onPurgeAll();
              } else {
                confirmingPurgeAll = true;
              }
            }}
            class="shrink-0 px-2.5 py-1 rounded-sm border font-mono text-mono-sm transition-colors duration-state-change {confirmingPurgeAll
              ? 'border-danger bg-danger text-on-danger'
              : 'border-outline bg-surface-container-low text-on-surface-variant hover:text-danger'}"
          >
            {confirmingPurgeAll ? 'Confirm Wipe?' : 'Purge All'}
          </button>
        {/if}
      </div>

      <div class="grid grid-cols-2 gap-2 p-2 rounded bg-surface-container-low border border-outline">
        <button
          type="button"
          disabled={entries.length === 0}
          onclick={onExportVault}
          class="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface hover:bg-surface-container-high disabled:opacity-45 transition-colors duration-state-change"
        >
          <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 text-safety-orange" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M8 2.5V9.5M8 9.5L5.2 6.7M8 9.5L10.8 6.7" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M3 12.5H13" stroke-linecap="round" />
          </svg>
          <span>Export .json</span>
        </button>

        <button
          type="button"
          onclick={() => fileInputEl?.click()}
          class="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
        >
          <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 text-on-surface-variant" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M8 9.5V2.5M8 2.5L5.2 5.3M8 2.5L10.8 5.3" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M3 12.5H13" stroke-linecap="round" />
          </svg>
          <span>Import .json</span>
        </button>

        <input
          bind:this={fileInputEl}
          type="file"
          accept=".json,application/json"
          onchange={handleFileSelected}
          class="hidden"
          aria-hidden="true"
          tabindex="-1"
        />
      </div>

      <div class="flex flex-col gap-gutter-sm overflow-y-auto flex-1 pr-0.5">
        {#if entries.length === 0}
          <div
            class="p-gutter-md rounded bg-surface-container-low border border-outline font-body text-body-sm text-on-surface-variant"
          >
            Vault is empty. Save a configuration to store it locally.
          </div>
        {:else}
          {#each entries as entry (entry.id)}
            <article
              class="rounded bg-surface-container-low border border-outline p-gutter-md flex flex-col gap-gutter-xs"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-mono-md text-on-surface truncate">
                  {entry.label}
                </span>
                <span class="font-mono text-mono-sm text-safety-orange tabular-nums shrink-0">
                  {getCountdown(entry)}
                </span>
              </div>

              <div class="font-mono text-mono-sm text-on-surface-variant">
                {entry.subtitle}
              </div>

              <div class="flex items-center gap-gutter-sm pt-2 border-t border-outline mt-1">
                <button
                  type="button"
                  onclick={() => onLoad(entry.id)}
                  class="px-3 py-1 rounded-sm bg-surface-container-high border border-outline font-label text-label-md text-on-surface hover:border-outline-variant transition-colors duration-state-change"
                >
                  Load
                </button>
                <button
                  type="button"
                  onclick={() => onPurge(entry.id)}
                  class="px-3 py-1 rounded-sm bg-surface-container border border-outline font-label text-label-md text-on-surface-variant hover:text-danger transition-colors duration-state-change"
                >
                  Purge
                </button>
              </div>
            </article>
          {/each}
        {/if}
      </div>
    </aside>
  </div>
{/if}

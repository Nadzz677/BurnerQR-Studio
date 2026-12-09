<script lang="ts">
  import {
    ECC_RECOVERY_MAP,
    type AutoWipeTimer,
    type CardFormat,
    type CardTheme,
    type EccLevel,
    type EditorState,
    type QrMode,
    type QrStyle,
    type WifiSecurity,
  } from '../qr/encoder';

  interface Props {
    editor: EditorState;
    onSaveToVault: () => void;
    onNotify: (msg: string) => void;
  }

  let { editor = $bindable(), onSaveToVault, onNotify }: Props = $props();

  let showInputPassword = $state(false);

  const modes: { id: QrMode; label: string; shortLabel: string }[] = [
    { id: 'wifi', label: 'Wi-Fi Access', shortLabel: 'Wi-Fi' },
    { id: 'link', label: 'Burner Link', shortLabel: 'Link' },
    { id: 'vcard', label: 'vCard Contact', shortLabel: 'vCard' },
  ];

  const securities: { value: WifiSecurity; label: string }[] = [
    { value: 'WPA2/WPA3', label: 'WPA2/3' },
    { value: 'WEP', label: 'WEP' },
    { value: 'None', label: 'None' },
  ];

  const themes: { id: CardTheme; label: string; dotClass: string; innerDot?: boolean }[] = [
    {
      id: 'bench-paper',
      label: 'Bench Paper',
      dotClass: 'bg-paper-light border border-outline-variant',
      innerDot: true,
    },
    {
      id: 'obsidian',
      label: 'Obsidian',
      dotClass: 'bg-obsidian-card border border-outline-variant',
    },
    {
      id: 'hospitality',
      label: 'Hospitality',
      dotClass: 'bg-hospitality-linen border border-on-hospitality-linen',
    },
    {
      id: 'blueprint',
      label: 'Blueprint',
      dotClass: 'bg-blueprint-navy border border-outline-variant',
    },
  ];

  const qrStyles: { id: QrStyle; label: string }[] = [
    { id: 'square', label: 'Square' },
    { id: 'rounded', label: 'Rounded' },
    { id: 'pixel', label: 'Pixel' },
  ];

  const formats: { value: CardFormat; label: string }[] = [
    { value: 'Standard Card', label: 'Standard' },
    { value: 'Lock-Screen 9:16', label: '9:16' },
    { value: 'Print Cutout', label: 'Cutout' },
  ];

  const eccLevels: EccLevel[] = ['L', 'M', 'Q', 'H'];
  const timers: AutoWipeTimer[] = ['Never', '1 Hour', '24 Hours', 'Single Scan'];

  const passwordMeta = $derived.by(() => {
    const len = editor.wifi.password.length;
    if (editor.wifi.security === 'None') {
      return { text: `${len} CHARS • OPEN`, tone: 'text-on-surface-variant' };
    }
    if (len >= 12) {
      return { text: `${len} CHARS • STRONG`, tone: 'text-verified-green' };
    }
    if (len >= 8) {
      return { text: `${len} CHARS • MODERATE`, tone: 'text-on-surface' };
    }
    return { text: `${len} CHARS • WEAK`, tone: 'text-danger' };
  });

  function selectFormat(fmt: CardFormat) {
    editor.cardFormat = fmt;
    onNotify(`Card format set to ${fmt}.`);
  }
</script>

<section
  aria-label="Configuration Controls"
  class="no-print p-gutter-md lg:p-gutter-xl border-b lg:border-b-0 lg:border-r border-outline flex flex-col gap-gutter-lg"
>
  <div class="flex flex-col gap-gutter-lg">
    <div
      role="tablist"
      aria-label="Payload Mode"
      class="grid grid-cols-3 p-1 rounded bg-surface-container border border-outline gap-1"
    >
      {#each modes as modeItem}
        {@const active = editor.mode === modeItem.id}
        <button
          role="tab"
          id={`tab-${modeItem.id}`}
          type="button"
          aria-selected={active}
          aria-controls={`panel-${modeItem.id}`}
          tabindex={active ? 0 : -1}
          onclick={() => (editor.mode = modeItem.id)}
          class="px-2 sm:px-3 py-2 rounded-sm font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange text-center {active
            ? 'bg-surface-container-high text-on-surface border border-outline-variant'
            : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
        >
          <span class="sm:hidden">{modeItem.shortLabel}</span>
          <span class="hidden sm:inline">{modeItem.label}</span>
        </button>
      {/each}
    </div>

    {#if editor.mode === 'wifi'}
      <div
        role="tabpanel"
        id="panel-wifi"
        aria-labelledby="tab-wifi"
        tabindex="0"
        class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div class="flex items-center justify-between border-b border-outline pb-3">
          <h2 class="font-headline text-headline-md text-on-surface">Network Credentials</h2>
          <span class="font-mono text-mono-sm text-on-surface-variant">IEEE 802.11</span>
        </div>

        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-sm text-on-surface-variant uppercase">
            Network Name (SSID)
          </span>
          <input
            type="text"
            bind:value={editor.wifi.ssid}
            placeholder="Enter network SSID"
            class="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface placeholder:text-on-surface-variant focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none transition-colors duration-state-change"
          />
        </label>

        <div class="flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between gap-gutter-sm">
            <label
              for="wifi-password"
              class="font-label text-label-sm text-on-surface-variant uppercase"
            >
              Password
            </label>
            <span class="font-mono text-mono-sm tabular-nums {passwordMeta.tone}">
              {passwordMeta.text}
            </span>
          </div>
          <div class="relative flex items-center">
            <input
              id="wifi-password"
              type={showInputPassword ? 'text' : 'password'}
              bind:value={editor.wifi.password}
              disabled={editor.wifi.security === 'None'}
              placeholder={editor.wifi.security === 'None' ? 'No password required' : 'Enter passphrase'}
              class="w-full rounded bg-surface-container-low border border-outline pl-3 pr-11 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface placeholder:text-on-surface-variant disabled:opacity-50 focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none transition-colors duration-state-change"
            />
            <button
              type="button"
              aria-label={showInputPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showInputPassword}
              onclick={() => (showInputPassword = !showInputPassword)}
              class="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded bg-surface-container text-on-surface-variant border border-outline hover:text-on-surface hover:border-outline-variant focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
            >
              {#if showInputPassword}
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M3 3L17 17" stroke-linecap="round" />
                  <path d="M8.5 8.6a2.2 2.2 0 0 0 2.9 2.9" stroke-linecap="round" />
                  <path d="M5.6 5.8C3.9 7 2.8 8.6 2.3 10c1.3 3.1 4.3 5 7.7 5 1.3 0 2.6-.3 3.7-.9M12 5.3c2.5.7 4.6 2.4 5.7 4.7-.5 1.1-1.2 2.1-2.1 2.9" stroke-linecap="round" />
                </svg>
              {:else}
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M2.3 10C3.6 6.9 6.6 5 10 5s6.4 1.9 7.7 5c-1.3 3.1-4.3 5-7.7 5s-6.4-1.9-7.7-5Z" />
                  <circle cx="10" cy="10" r="2.2" />
                </svg>
              {/if}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-1">
          <div class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">
              Security Protocol
            </span>
            <div
              role="radiogroup"
              aria-label="Security Protocol"
              class="grid grid-cols-3 p-1 rounded bg-surface-container-low border border-outline gap-1"
            >
              {#each securities as sec}
                {@const active = editor.wifi.security === sec.value}
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onclick={() => (editor.wifi.security = sec.value)}
                  class="px-2 py-1.5 rounded-sm font-mono text-mono-sm transition-colors duration-state-change {active
                    ? 'bg-surface-container-high text-on-surface border border-outline-variant'
                    : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
                >
                  {sec.label}
                </button>
              {/each}
            </div>
          </div>

          <div class="flex flex-col justify-end">
            <div
              class="flex items-center justify-between gap-gutter-md px-3 py-2 rounded bg-surface-container-low border border-outline"
            >
              <span class="font-body text-body-md text-on-surface">Hidden Network</span>
              <button
                type="button"
                role="switch"
                aria-label="Hidden Network"
                aria-checked={editor.wifi.hidden}
                onclick={() => (editor.wifi.hidden = !editor.wifi.hidden)}
                class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange {editor.wifi.hidden
                  ? 'border-safety-orange bg-safety-orange'
                  : 'border-outline bg-surface-container'}"
              >
                <span
                  class="pointer-events-none inline-block h-4 w-4 translate-y-[3px] rounded-full transition-transform duration-state-change {editor.wifi.hidden
                    ? 'translate-x-6 bg-on-safety-orange'
                    : 'translate-x-1 bg-on-surface-variant'}"
                ></span>
              </button>
            </div>
          </div>
        </div>

        <label class="flex flex-col gap-gutter-xs">
          <div class="flex items-center justify-between gap-gutter-sm">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">
              Guest Note (Optional)
            </span>
            <span class="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {(editor.wifi.guestNote ?? '').length}/64
            </span>
          </div>
          <input
            type="text"
            maxlength="64"
            bind:value={editor.wifi.guestNote}
            placeholder="e.g. Room 4B • Checkout 11:00 AM"
            class="w-full rounded bg-surface-container-low border border-outline px-3 py-2 font-mono text-[16px] sm:text-mono-md text-on-surface placeholder:text-on-surface-variant focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none transition-colors duration-state-change"
          />
        </label>
      </div>
    {:else if editor.mode === 'link'}
      <div
        role="tabpanel"
        id="panel-link"
        aria-labelledby="tab-link"
        tabindex="0"
        class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div class="flex items-center justify-between border-b border-outline pb-3">
          <h2 class="font-headline text-headline-md text-on-surface">
            Burner Link or Plaintext
          </h2>
          <span class="font-mono text-mono-sm text-on-surface-variant">UTF-8 RAW</span>
        </div>

        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-sm text-on-surface-variant uppercase">Card Label</span>
          <input
            type="text"
            bind:value={editor.link.title}
            placeholder="Short label for card header"
            class="w-full rounded bg-surface-container-low border border-outline px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface placeholder:text-on-surface-variant focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none transition-colors duration-state-change"
          />
        </label>

        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-sm text-on-surface-variant uppercase">
            URL or Secret Note
          </span>
          <textarea
            rows="3"
            bind:value={editor.link.payload}
            placeholder="https://... or plain text payload"
            class="w-full rounded bg-surface-container-low border border-outline px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface placeholder:text-on-surface-variant focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none transition-colors duration-state-change resize-none"
          ></textarea>
        </label>
      </div>
    {:else}
      <div
        role="tabpanel"
        id="panel-vcard"
        aria-labelledby="tab-vcard"
        tabindex="0"
        class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div class="flex items-center justify-between border-b border-outline pb-3">
          <h2 class="font-headline text-headline-md text-on-surface">vCard 3.0 Contact</h2>
          <span class="font-mono text-mono-sm text-on-surface-variant">BEGIN:VCARD</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">
              Full Name
            </span>
            <input
              type="text"
              bind:value={editor.vcard.name}
              placeholder="Full name"
              class="w-full rounded bg-surface-container-low border border-outline px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none"
            />
          </label>
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">
              Organization
            </span>
            <input
              type="text"
              bind:value={editor.vcard.org}
              placeholder="Company or studio"
              class="w-full rounded bg-surface-container-low border border-outline px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none"
            />
          </label>
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">Phone</span>
            <input
              type="tel"
              bind:value={editor.vcard.phone}
              placeholder="+1 555 0100"
              class="w-full rounded bg-surface-container-low border border-outline px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none"
            />
          </label>
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">Email</span>
            <input
              type="email"
              bind:value={editor.vcard.email}
              placeholder="name@domain.com"
              class="w-full rounded bg-surface-container-low border border-outline px-3 py-2.5 font-mono text-[16px] sm:text-mono-md text-on-surface focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none"
            />
          </label>
        </div>
      </div>
    {/if}
  </div>

  <!-- Card Styling & Auto-Wipe Controls -->
  <article
    class="rounded-md bg-surface-container border border-outline p-gutter-lg flex flex-col gap-gutter-md"
  >
    <header class="flex items-center justify-between border-b border-outline pb-3">
      <h2 class="font-headline text-headline-md text-on-surface">
        Card Styling &amp; Auto-Wipe
      </h2>
      <span class="font-mono text-mono-sm text-on-surface-variant">LOCAL ONLY</span>
    </header>

    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-on-surface-variant uppercase">Card Theme</span>
      <div
        role="radiogroup"
        aria-label="Card Theme"
        class="grid grid-cols-2 sm:grid-cols-4 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
      >
        {#each themes as t}
          {@const active = editor.surfaceTheme === t.id}
          <button
            type="button"
            role="radio"
            aria-checked={active}
            onclick={() => (editor.surfaceTheme = t.id)}
            class="inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-sm font-label text-label-sm transition-colors duration-state-change {active
              ? 'bg-surface-container-high text-on-surface border border-outline-variant'
              : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
          >
            <span
              class="w-3 h-3 rounded-full inline-flex items-center justify-center shrink-0 {t.dotClass}"
              aria-hidden="true"
            >
              {#if t.innerDot}
                <span class="w-1.5 h-1.5 rounded-full bg-safety-orange"></span>
              {/if}
            </span>
            <span>{t.label}</span>
          </button>
        {/each}
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-sm text-on-surface-variant uppercase">QR Style</span>
        <div
          role="radiogroup"
          aria-label="QR Matrix Shape"
          class="grid grid-cols-3 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
        >
          {#each qrStyles as styleItem}
            {@const active = editor.qrStyle === styleItem.id}
            <button
              type="button"
              role="radio"
              aria-checked={active}
              onclick={() => (editor.qrStyle = styleItem.id)}
              class="px-2 py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change text-center {active
                ? 'bg-surface-container-high text-on-surface border border-outline-variant'
                : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
            >
              {styleItem.label}
            </button>
          {/each}
        </div>
      </div>

      <div class="flex flex-col justify-end">
        <div
          class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline-variant"
        >
          <span class="font-body text-body-md text-on-surface">Show Password on Card</span>
          <button
            type="button"
            role="switch"
            aria-label="Show Password on Card"
            aria-checked={editor.showPasswordOnCard}
            onclick={() => (editor.showPasswordOnCard = !editor.showPasswordOnCard)}
            class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange {editor.showPasswordOnCard
              ? 'border-safety-orange bg-safety-orange'
              : 'border-outline bg-surface-container'}"
          >
            <span
              class="pointer-events-none inline-block h-4 w-4 translate-y-[3px] rounded-full transition-transform duration-state-change {editor.showPasswordOnCard
                ? 'translate-x-6 bg-on-safety-orange'
                : 'translate-x-1 bg-on-surface-variant'}"
            ></span>
          </button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-sm text-on-surface-variant uppercase">Format</span>
        <div
          role="radiogroup"
          aria-label="Export Format"
          class="grid grid-cols-3 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
        >
          {#each formats as fmt}
            {@const active = editor.cardFormat === fmt.value}
            <button
              type="button"
              role="radio"
              aria-checked={active}
              onclick={() => selectFormat(fmt.value)}
              class="px-2 py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change text-center {active
                ? 'bg-surface-container-high text-on-surface border border-outline-variant'
                : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
            >
              {fmt.label}
            </button>
          {/each}
        </div>
      </div>

      <div class="flex flex-col gap-gutter-xs">
        <div class="flex items-center justify-between">
          <span class="font-label text-label-sm text-on-surface-variant uppercase">
            Error Correction
          </span>
          <span class="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {ECC_RECOVERY_MAP[editor.ecc]}
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Error Correction Level"
          class="grid grid-cols-4 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
        >
          {#each eccLevels as lvl}
            {@const active = editor.ecc === lvl}
            <button
              type="button"
              role="radio"
              aria-checked={active}
              onclick={() => (editor.ecc = lvl)}
              class="py-1.5 rounded-sm font-mono text-mono-md transition-colors duration-state-change {active
                ? 'bg-surface-container-high text-on-surface border border-outline-variant'
                : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
            >
              {lvl}
            </button>
          {/each}
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-gutter-xs pt-1">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-xs">
        <span class="font-label text-label-sm text-on-surface-variant uppercase">
          Auto-Wipe Timer (Vault)
        </span>
        <button
          type="button"
          onclick={onSaveToVault}
          class="self-start sm:self-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
        >
          <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 text-safety-orange" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M8 3v10M3 8h10" stroke-linecap="round" />
          </svg>
          <span>Save to Vault</span>
        </button>
      </div>

      <div
        role="radiogroup"
        aria-label="Self-Destruct Timer"
        class="grid grid-cols-2 sm:grid-cols-4 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
      >
        {#each timers as timerOpt}
          {@const active = editor.timer === timerOpt}
          <button
            type="button"
            role="radio"
            aria-checked={active}
            onclick={() => (editor.timer = timerOpt)}
            class="px-2 py-1.5 rounded-sm font-mono text-mono-sm transition-colors duration-state-change {active
              ? 'bg-surface-container-high text-on-surface border border-outline-variant'
              : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
          >
            {timerOpt}
          </button>
        {/each}
      </div>
    </div>
  </article>
</section>

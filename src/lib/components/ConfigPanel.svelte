<script lang="ts">
  import {
    generateStrongPassword,
    type AutoWipeTimer,
    type CardDecor,
    type CardFormat,
    type CardTheme,
    type CustomTimerUnit,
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

  const themes: { id: CardTheme; label: string; swatch: string; ring: string; innerDot?: boolean }[] = [
    { id: 'bench-paper', label: 'Bench Paper', swatch: '#F6F5F2', ring: '#C8C3B8', innerDot: true },
    { id: 'obsidian', label: 'Obsidian', swatch: '#141518', ring: '#44413A' },
    { id: 'hospitality', label: 'Hospitality', swatch: '#2B2118', ring: '#5A4636' },
    { id: 'blueprint', label: 'Blueprint', swatch: '#162436', ring: '#324863' },
    { id: 'forest', label: 'Forest', swatch: '#13261E', ring: '#2B4D3E' },
    { id: 'cobalt', label: 'Cobalt', swatch: '#123985', ring: '#315CB3' },
    { id: 'terracotta', label: 'Terracotta', swatch: '#8A2914', ring: '#B84A32' },
    { id: 'mint-lab', label: 'Mint Lab', swatch: '#DCEEE5', ring: '#A7CEBB' },
    { id: 'ochre', label: 'Ochre', swatch: '#F2D88F', ring: '#CBB065' },
    { id: 'slate', label: 'Slate', swatch: '#2A2F36', ring: '#49525E' },
  ];

  const qrStyles: { id: QrStyle; label: string }[] = [
    { id: 'square', label: 'Square' },
    { id: 'rounded', label: 'Rounded' },
    { id: 'pixel', label: 'Pixel' },
    { id: 'diamond', label: 'Diamond' },
    { id: 'bars', label: 'Bars' },
    { id: 'leaf', label: 'Leaf' },
  ];

  const formats: { value: CardFormat; label: string }[] = [
    { value: 'Standard Card', label: 'Standard' },
    { value: 'Lock-Screen 9:16', label: '9:16' },
    { value: 'Print Cutout', label: 'Cutout' },
    { value: 'Square 1:1', label: 'Square' },
    { value: 'Wide Badge', label: 'Wide' },
    { value: 'Table Tent', label: 'Tent' },
  ];

  const decorOptions: { id: CardDecor; label: string }[] = [
    { id: 'decorated', label: 'Decorated' },
    { id: 'minimal', label: 'Minimal' },
  ];
  const timers: AutoWipeTimer[] = ['Never', '1 Hour', '24 Hours', 'Single Scan', 'Custom'];
  const customUnits: { id: CustomTimerUnit; label: string }[] = [
    { id: 'minutes', label: 'Minutes' },
    { id: 'hours', label: 'Hours' },
    { id: 'days', label: 'Days' },
  ];

  const timerHint = $derived.by(() => {
    if (editor.timer === 'Never') {
      return 'Stays in your local Vault until you manually purge it.';
    }
    if (editor.timer === '1 Hour') {
      return 'Automatically deletes this saved entry from your local Vault after 1 hour.';
    }
    if (editor.timer === '24 Hours') {
      return 'Automatically deletes this saved entry from your local Vault after 24 hours.';
    }
    if (editor.timer === 'Single Scan') {
      return 'Deletes this saved entry from your local Vault immediately after you load it once.';
    }
    const val = Math.max(1, Math.min(999, Math.floor(Number(editor.customTimerValue) || 1)));
    const unitLabel =
      val === 1 ? editor.customTimerUnit.slice(0, -1) : editor.customTimerUnit;
    return `Automatically deletes this saved entry from your local Vault after ${val} ${unitLabel}.`;
  });

  function generateWifiPassphrase() {
    editor.wifi.password = generateStrongPassword(20);
    if (editor.wifi.security === 'None') {
      editor.wifi.security = 'WPA2/WPA3';
    }
    onNotify('Generated new 20-char Wi-Fi password.');
  }

  function clearActiveForm() {
    if (editor.mode === 'wifi') {
      editor.wifi = {
        ssid: '',
        password: '',
        security: 'WPA2/WPA3',
        hidden: false,
        guestNote: '',
      };
      onNotify('Cleared Wi-Fi credentials.');
    } else if (editor.mode === 'link') {
      editor.link = { title: '', payload: '' };
      onNotify('Cleared Burner Link fields.');
    } else {
      editor.vcard = { name: '', org: '', phone: '', email: '' };
      onNotify('Cleared vCard contact fields.');
    }
  }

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
          <div class="flex items-center gap-2">
            <span class="font-mono text-mono-sm text-on-surface-variant">IEEE 802.11</span>
            <button
              type="button"
              onclick={clearActiveForm}
              class="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline font-mono text-mono-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              Clear
            </button>
          </div>

          <div
            class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline mt-1"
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
            <div class="flex items-center gap-2">
              <span class="font-mono text-mono-sm tabular-nums {passwordMeta.tone}">
                {passwordMeta.text}
              </span>
              <button
                type="button"
                onclick={generateWifiPassphrase}
                class="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline font-mono text-mono-sm text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-safety-orange transition-colors duration-state-change"
              >
                Generate
              </button>
            </div>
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

          <div
            class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline mt-1"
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

          <div
            class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline mt-1"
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
          <div class="flex items-center gap-2">
            <span class="font-mono text-mono-sm text-on-surface-variant">UTF-8 RAW</span>
            <button
              type="button"
              onclick={clearActiveForm}
              class="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline font-mono text-mono-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              Clear
            </button>
          </div>

          <div
            class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline mt-1"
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
          <div class="flex items-center gap-2">
            <span class="font-mono text-mono-sm text-on-surface-variant">BEGIN:VCARD</span>
            <button
              type="button"
              onclick={clearActiveForm}
              class="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline font-mono text-mono-sm text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              Clear
            </button>
          </div>

          <div
            class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline mt-1"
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
      <div class="flex items-center justify-between">
        <span class="font-label text-label-sm text-on-surface-variant uppercase">Card Theme</span>
        <span class="font-mono text-mono-sm text-on-surface-variant">10 PRESETS</span>
      </div>
      <div
        role="radiogroup"
        aria-label="Card Theme"
        class="grid grid-cols-2 sm:grid-cols-5 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
      >
        {#each themes as t}
          {@const active = editor.surfaceTheme === t.id}
          <button
            type="button"
            role="radio"
            aria-checked={active}
            onclick={() => (editor.surfaceTheme = t.id)}
            class="inline-flex items-center justify-start gap-1.5 px-2 py-2 rounded-sm font-label text-label-sm transition-colors duration-state-change {active
              ? 'bg-surface-container-high text-on-surface border border-outline-variant'
              : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
          >
            <span
              class="card-theme-{t.id} swatch-dot w-3 h-3 rounded-full border inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {#if t.innerDot}
                <span class="w-1.5 h-1.5 rounded-full bg-safety-orange"></span>
              {/if}
            </span>
            <span class="truncate">{t.label}</span>
          </button>
        {/each}
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <div class="flex items-center justify-between">
          <span class="font-label text-label-sm text-on-surface-variant uppercase">QR Style</span>
          <span class="font-mono text-mono-sm text-on-surface-variant">6 STYLES</span>
        </div>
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

      <div class="flex flex-col gap-gutter-xs">
        <div class="flex items-center justify-between">
          <span class="font-label text-label-sm text-on-surface-variant uppercase">Format</span>
          <span class="font-mono text-mono-sm text-on-surface-variant">6 LAYOUTS</span>
        </div>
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
    </div>

    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-on-surface-variant uppercase">
        Card Visuals
      </span>
      <div
        role="radiogroup"
        aria-label="Card Visuals"
        class="grid grid-cols-2 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
      >
        {#each decorOptions as decor}
          {@const active = editor.cardDecor === decor.id}
          <button
            type="button"
            role="radio"
            aria-checked={active}
            onclick={() => (editor.cardDecor = decor.id)}
            class="px-2 py-1.5 rounded-sm font-label text-label-sm transition-colors duration-state-change text-center {active
              ? 'bg-surface-container-high text-on-surface border border-outline-variant'
              : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
          >
            {decor.label}
          </button>
        {/each}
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
        class="grid grid-cols-2 sm:grid-cols-5 p-1 rounded bg-surface-container-low border border-outline-variant gap-1"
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

      {#if editor.timer === 'Custom'}
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded bg-surface-container-low border border-outline-variant">
          <label class="flex items-center gap-2 shrink-0">
            <span class="font-label text-label-sm text-on-surface-variant uppercase">Duration</span>
            <input
              type="number"
              min="1"
              max="999"
              step="1"
              bind:value={editor.customTimerValue}
              onchange={() => {
                editor.customTimerValue = Math.max(
                  1,
                  Math.min(999, Math.floor(Number(editor.customTimerValue) || 1))
                );
              }}
              class="w-20 rounded bg-surface-container border border-outline-variant px-2.5 py-1.5 font-mono text-[16px] sm:text-mono-md text-on-surface tabular-nums focus:border-safety-orange focus:ring-1 focus:ring-safety-orange focus:outline-none"
            />
          </label>
          <div
            role="radiogroup"
            aria-label="Custom Timer Unit"
            class="grid grid-cols-3 flex-1 p-0.5 rounded bg-surface-container border border-outline gap-0.5"
          >
            {#each customUnits as unitOpt}
              {@const unitActive = editor.customTimerUnit === unitOpt.id}
              <button
                type="button"
                role="radio"
                aria-checked={unitActive}
                onclick={() => (editor.customTimerUnit = unitOpt.id)}
                class="px-2 py-1 rounded-sm font-mono text-mono-sm transition-colors duration-state-change {unitActive
                  ? 'bg-surface-container-high text-on-surface border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent'}"
              >
                {unitOpt.label}
              </button>
            {/each}
          </div>

          <div
            class="flex items-center justify-between gap-gutter-sm px-3 py-2 rounded bg-surface-container-low border border-outline mt-1"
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
      {/if}

      <p class="font-body text-body-sm text-on-surface-variant">
        {timerHint}
      </p>
    </div>
  </article>
</section>

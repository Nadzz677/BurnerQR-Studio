<script lang="ts">
  import { onMount } from 'svelte';
  import Header from './lib/components/Header.svelte';
  import InteractiveDotGrid from './lib/components/InteractiveDotGrid.svelte';
  import QuickStartRibbon from './lib/components/QuickStartRibbon.svelte';
  import ConfigPanel from './lib/components/ConfigPanel.svelte';
  import CardPreview from './lib/components/CardPreview.svelte';
  import VaultDrawer from './lib/components/VaultDrawer.svelte';
  import EditorialSections from './lib/components/EditorialSections.svelte';
  import Footer from './lib/components/Footer.svelte';
  import {
    buildPayload,
    generateQrMatrix,
    type EditorState,
  } from './lib/qr/encoder';
  import { vaultStore } from './lib/vault/vault.svelte';

  const THEME_KEY = 'burnerqr-theme';

  let theme = $state<'light' | 'dark'>('light');
  let vaultOpen = $state(false);
  let toastMessage = $state<string | null>(null);

  let editor = $state<EditorState>({
    mode: 'wifi',
    wifi: {
      ssid: 'BRAUN_LAB_5G',
      password: 'Tactile-Grid-09!',
      security: 'WPA2/WPA3',
      hidden: false,
      guestNote: '',
    },
    link: {
      title: 'TEMP_DROP_04',
      payload: 'https://drop.local/s/8841-alpha',
    },
    vcard: {
      name: 'Dieter Lindqvist',
      org: 'Kronberg Industrial',
      phone: '+49 6173 90210',
      email: 'dieter@kronberg.ch',
    },
    surfaceTheme: 'bench-paper',
    qrStyle: 'square',
    cardFormat: 'Standard Card',
    cardDecor: 'decorated',
    ecc: 'M',
    showPasswordOnCard: false,
    timer: '24 Hours',
    customTimerValue: 30,
    customTimerUnit: 'minutes',
  });

  const payload = $derived(buildPayload(editor));
  const matrix = $derived(generateQrMatrix(payload, editor.ecc));

  function applyTheme(next: 'light' | 'dark') {
    theme = next;
    if (typeof document !== 'undefined') {
      if (next === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', next === 'dark' ? '#151513' : '#EAE8E3');
      }
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(THEME_KEY, next);
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }

  function toggleTheme() {
    applyTheme(theme === 'light' ? 'dark' : 'light');
  }

  function notify(msg: string) {
    toastMessage = msg;
  }

  async function handleSaveToVault() {
    const saved = await vaultStore.saveFromEditor(editor);
    const timerDesc =
      saved.timer === 'Custom'
        ? `${saved.customTimerValue ?? 30} ${saved.customTimerUnit ?? 'minutes'}`
        : saved.timer;
    notify(`Saved "${saved.label}" to local vault (${timerDesc}).`);
  }

  async function handleLoadFromVault(id: string) {
    const entry = await vaultStore.loadEntry(id);
    if (!entry) return;

    editor.mode = entry.mode;
    editor.wifi = { ...entry.wifi };
    editor.link = { ...entry.link };
    editor.vcard = { ...entry.vcard };
    editor.surfaceTheme = entry.surfaceTheme;
    editor.qrStyle = entry.qrStyle;
    editor.cardFormat = entry.cardFormat;
    editor.cardDecor = entry.cardDecor ?? 'decorated';
    editor.ecc = entry.ecc;
    editor.showPasswordOnCard = entry.showPasswordOnCard;
    editor.timer = entry.timer;
    editor.customTimerValue = entry.customTimerValue ?? 30;
    editor.customTimerUnit = entry.customTimerUnit ?? 'minutes';

    vaultOpen = false;
    notify(
      entry.singleScan
        ? `Loaded "${entry.label}" and wiped single-scan entry from vault.`
        : `Loaded "${entry.label}" from local vault.`
    );
  }

  async function handlePurgeFromVault(id: string) {
    await vaultStore.purge(id);
  }

  async function handlePurgeAllFromVault() {
    await vaultStore.purgeAll();
    notify('All entries purged from local vault.');
  }

  function handleExportVault() {
    const json = vaultStore.exportVaultJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `burnerqr-vault-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`Exported ${vaultStore.entries.length} vault card(s) to local JSON.`);
  }

  async function handleImportVault(rawText: string) {
    try {
      const { imported, skippedExpired } = await vaultStore.importVaultJson(rawText);
      if (imported === 0 && skippedExpired === 0) {
        notify('No valid vault cards found in file.');
      } else if (skippedExpired > 0) {
        notify(`Imported ${imported} card(s); skipped ${skippedExpired} expired.`);
      } else {
        notify(`Imported ${imported} card(s) into local vault.`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to import vault file.');
    }
  }

  onMount(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const savedTheme = localStorage.getItem(THEME_KEY);
        if (savedTheme === 'dark' || savedTheme === 'light') {
          applyTheme(savedTheme);
        }
      }
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
    void vaultStore.init();

    return () => {
      vaultStore.destroy();
    };
  });
</script>

<InteractiveDotGrid {theme} />

<div class="relative z-10 min-h-screen flex flex-col text-on-surface">
  <Header
    vaultCount={vaultStore.entries.length}
    {theme}
    onOpenVault={() => (vaultOpen = true)}
    onToggleTheme={toggleTheme}
  />

  <QuickStartRibbon />

  <main class="flex-1 grid grid-cols-1 lg:grid-cols-[55fr_45fr] min-h-0">
    <ConfigPanel
      bind:editor
      onSaveToVault={handleSaveToVault}
      onNotify={notify}
    />

    <CardPreview
      {editor}
      {matrix}
      {toastMessage}
      onDismissToast={() => (toastMessage = null)}
      onNotify={notify}
    />
  </main>

  <EditorialSections />

  <Footer />

  <VaultDrawer
    open={vaultOpen}
    entries={vaultStore.entries}
    getCountdown={(entry) => vaultStore.getCountdown(entry)}
    onClose={() => (vaultOpen = false)}
    onLoad={handleLoadFromVault}
    onPurge={handlePurgeFromVault}
    onPurgeAll={handlePurgeAllFromVault}
    onExportVault={handleExportVault}
    onImportVault={handleImportVault}
  />
</div>

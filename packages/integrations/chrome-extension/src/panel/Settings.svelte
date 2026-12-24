<script lang="ts">
  import { ArrowLeft } from "lucide";
  import type { ConnectionState, TaskBackend } from "#chrome-extension/backend/backend";
  import { tr } from "#chrome-extension/i18n";
  import Connect from "./Connect.svelte";
  import Icon from "./Icon.svelte";

  interface Props {
    backend: TaskBackend;
    connection: ConnectionState;
    vault: string | null;
    onBack: () => void;
  }

  let { backend, connection, vault, onBack }: Props = $props();

  // Chrome leaves the shortcut out without a word if another extension has it, so show the real one
  let shortcut = $state("");
  const readShortcut = async () => {
    shortcut = (await chrome.commands.getAll()).find((c) => c.name === "capture")?.shortcut ?? "";
  };
  void readShortcut();
</script>

<!-- The user may come back from Chrome's page for shortcuts -->
<svelte:window onfocus={readShortcut} />

<header>
  <button class="icon-button" aria-label={tr("back")} title={tr("back")} onclick={onBack}><Icon icon={ArrowLeft} /></button>
  <h1>{tr("settings")}</h1>
</header>

{#if connection === "unpaired"}
  <Connect {backend} />
{:else}
  <section class="card">
    <h2>{tr("connection")}</h2>
    <p>{vault === null ? tr("notConnected") : tr("connectedTo", { name: vault })}</p>
    <button class="button" onclick={() => backend.disconnect()}>{tr("disconnect")}</button>
  </section>
{/if}

<section class="card">
  <h2>{tr("shortcut")}</h2>
  <p>{tr("shortcutText")} <kbd>{shortcut || tr("shortcutNone")}</kbd></p>
  <!-- A page of Chrome itself, which a link can't open -->
  <button class="button" onclick={() => chrome.tabs.create({ url: "chrome://extensions/shortcuts" })}>{tr("changeShortcut")}</button>
</section>

<style>
  header {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  h1 {
    font-size: 16px;
  }

  h2 {
    font-size: 13px;
  }

  section {
    display: grid;
    gap: 8px;
    justify-items: start;
    padding: 14px;
  }

  kbd {
    font: inherit;
    font-weight: 600;
  }
</style>

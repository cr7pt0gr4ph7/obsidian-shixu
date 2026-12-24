<script lang="ts">
  import { onDestroy } from "svelte";
  import { spacedCode } from "@quiet-tasks/app-client";
  import type { PairingAttempt, TaskBackend } from "#chrome-extension/backend/backend";
  import { tr } from "#chrome-extension/i18n";

  let { backend }: { backend: TaskBackend } = $props();

  let attempt: PairingAttempt | null = $state.raw(null);
  let problem = $state("");

  onDestroy(() => attempt?.cancel());

  // @tg: implements:: [[openspec:chrome-extension#Connecting to Obsidian]]
  async function connect() {
    problem = "";
    const current = (attempt = backend.pair());
    const result = await current.result.catch(() => "unreachable" as const);
    if (attempt !== current) return;
    attempt = null;
    if (result !== "approved" && result !== "cancelled") problem = tr(`pairing_${result}`);
  }
</script>

<section class="card">
  <h2>{tr("unpairedTitle")}</h2>
  {#if attempt}
    <p>{tr("pairingCode")}</p>
    <!-- In two groups, as Obsidian shows it -->
    <p class="code" role="status">{spacedCode(attempt.code)}</p>
    <button class="button" onclick={() => attempt?.cancel()}>{tr("cancel")}</button>
  {:else}
    <p>{tr("unpairedText")}</p>
    {#if problem}<p class="problem" role="alert">{problem}</p>{/if}
    <button class="button primary" onclick={connect}>{tr("connect")}</button>
  {/if}
</section>

<style>
  section {
    display: grid;
    gap: 10px;
    justify-items: start;
    padding: 16px;
  }

  h2 {
    font-size: 15px;
  }

  .code {
    font: 600 26px/1.2 ui-monospace, monospace;
    letter-spacing: 0.12em;
  }

  .problem {
    color: var(--red);
  }
</style>

<script lang="ts">
  // A usage hint: lightbulb, text and the buttons "Show me", "Don't show again" and "Got it"; never blocks what is around it
  import { tr } from "#obsidian-plugin/i18n";
  import type { HintCardData } from "#obsidian-plugin/features/hints/manager";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";

  // @tg: implements:: [[openspec:usage-hints#Hint card]]
  let {
    card,
    onGotIt,
    onNever,
    onShowMe,
  }: { card: HintCardData; onGotIt: () => void; onNever: () => void; onShowMe: () => void } = $props();

  // "Tip: {{text}}": the part around the hint text comes from the locale, so the prefix can be bold without markup in it
  const MARK = "\u0000";
  const [tipBefore, tipAfter = ""] = $derived(tr("hints.tip", { text: MARK }).split(MARK));
</script>

<div class="qx-hint-card" role="status" data-hint-id={card.id}>
  <span class="qx-hint-icon" {@attach icon("lightbulb")}></span>
  <div class="qx-hint-body">
    <div class="qx-hint-text"><strong class="qx-hint-tip">{tipBefore.trimEnd()}</strong>{tipBefore.slice(tipBefore.trimEnd().length)}{card.text}{tipAfter}</div>
    <div class="qx-hint-btns">
      {#if card.target}
        <button class="qx-btn qx-btn-xs qx-hint-show" onclick={onShowMe}>{tr("hints.showMe")}</button>
      {/if}
      <button class="qx-btn qx-btn-xs qx-hint-never" onclick={onNever}>{tr("hints.dontShowAgain")}</button>
      <button class="qx-btn-primary qx-btn-xs qx-hint-ok" onclick={onGotIt}>{tr("hints.gotIt")}</button>
    </div>
  </div>
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="clickable-icon qx-hint-close" {@attach tooltip(tr("hints.close"))} onclick={onGotIt} {@attach icon("x")}></button>
</div>

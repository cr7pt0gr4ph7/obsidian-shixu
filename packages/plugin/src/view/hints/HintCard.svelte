<script lang="ts">
  // A usage hint: lightbulb, text and the buttons "Show me", the hint's own, "Don't show again" and "Got it"; never blocks what is around it.
  // Its confirmation, after a button turned something on, has a check mark instead and neither "Tip:" nor "Don't show again"
  import { tr } from "@quiet-tasks/i18n";
  import type { HintAction } from "#obsidian-plugin/features/hints/definitions";
  import type { HintCardData } from "#obsidian-plugin/features/hints/manager";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";

  // @tg: implements:: [[openspec:usage-hints#Hint card]]
  let {
    card,
    onGotIt,
    onNever,
    onShowMe,
    onAction,
  }: { card: HintCardData; onGotIt: () => void; onNever: () => void; onShowMe: () => void; onAction: (action: HintAction) => void } = $props();

  // "Tip: {{text}}": the part around the hint text comes from the locale, so the prefix can be bold without markup in it
  const MARK = "\u0000";
  const [tipBefore, tipAfter = ""] = $derived(tr("hints.tip", { text: MARK }).split(MARK));
</script>

<div class="qx-hint-card" role="status" data-hint-id={card.id}>
  <span class="qx-hint-icon" {@attach icon(card.confirmation ? "check" : "lightbulb")}></span>
  <div class="qx-hint-body">
    <div class="qx-hint-text">
      {#if card.confirmation}{card.text}{:else}<strong class="qx-hint-tip">{tipBefore.trimEnd()}</strong>{tipBefore.slice(tipBefore.trimEnd().length)}{card.text}{tipAfter}{/if}
    </div>
    <div class="qx-hint-btns">
      {#if card.target}
        <button class="qx-btn qx-btn-xs qx-hint-show" onclick={onShowMe}>{tr("hints.showMe")}</button>
      {/if}
      {#each card.actions ?? [] as { action, label, icon: name } (action)}
        <!-- The focus stays in the field the user is typing in -->
        <button class="qx-btn qx-btn-xs qx-hint-action" onmousedown={(ev) => ev.preventDefault()} onclick={() => onAction(action)}
          >{#if name}<span class="qx-btn-ic" {@attach icon(name)}></span>{/if}{label}</button
        >
      {/each}
      {#if !card.confirmation}
        <button class="qx-btn qx-btn-xs qx-hint-never" onclick={onNever}>{tr("hints.dontShowAgain")}</button>
      {/if}
      <button class="qx-btn-primary qx-btn-xs qx-hint-ok" onclick={onGotIt}>{tr("hints.gotIt")}</button>
    </div>
  </div>
  <IconButton class="clickable-icon qx-hint-close" icon="x" tip={tr("hints.close")} onclick={onGotIt} />
</div>

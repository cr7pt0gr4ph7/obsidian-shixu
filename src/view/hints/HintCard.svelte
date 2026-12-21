<script lang="ts">
  // A usage hint: lightbulb, text and the buttons "Show me", "Don't show again" and "Got it"; never blocks what is around it
  import { tr } from "../../i18n";
  import type { HintCardData } from "../../hints/manager";
  import { icon, tooltip } from "../attach";

  // @tg: implements:: [[openspec:usage-hints#Hint card]]
  let {
    card,
    onGotIt,
    onNever,
    onShowMe,
  }: { card: HintCardData; onGotIt: () => void; onNever: () => void; onShowMe: () => void } = $props();
</script>

<div class="sx-hint-card" role="status" data-hint-id={card.id}>
  <span class="sx-hint-icon" {@attach icon("lightbulb")}></span>
  <div class="sx-hint-body">
    <div class="sx-hint-text">{card.text}</div>
    <div class="sx-hint-btns">
      {#if card.target}
        <button class="sx-btn sx-btn-xs sx-hint-show" onclick={onShowMe}>{tr("hints.showMe")}</button>
      {/if}
      <button class="sx-btn sx-btn-xs sx-hint-never" onclick={onNever}>{tr("hints.dontShowAgain")}</button>
      <button class="sx-btn-primary sx-btn-xs sx-hint-ok" onclick={onGotIt}>{tr("hints.gotIt")}</button>
    </div>
  </div>
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="clickable-icon sx-hint-close" {@attach tooltip(tr("hints.close"))} onclick={onGotIt} {@attach icon("x")}></button>
</div>

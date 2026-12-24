<script lang="ts">
  /**
   * The header's "Undo" button. A click undoes the last action; resting the pointer on it, a long press or ↓ opens a list
   * of the last actions. Choosing one undoes it and every newer one, since a step can only be undone after the steps
   * made on top of it. A link leads to "Activity" for everything else.
   */
  import { tick } from "svelte";
  import type { UndoStep } from "@quiet-tasks/task-store/store";
  import { tr } from "@quiet-tasks/i18n";
  import { icon, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { sentence } from "#obsidian-plugin/view/undoNotice";
  import { HoverIntent, placeBelow, UNDO_LIST_LENGTH } from "./undoList";

  // @tg: implements:: [[openspec:task-operations#List of recent actions at the Undo button]]
  let { ctx, title, collapsible = false }: { ctx: QxViewContext; title: string; collapsible?: boolean } = $props();

  const uid = $props.id();
  let button = $state<HTMLButtonElement>();
  let list = $state<HTMLElement>();
  let open = $state(false);
  /** The entry the pointer or focus is on: it and those above it would be undone */
  let marked = $state(-1);

  const steps = $derived.by(() => {
    void ctx.rev;
    return ctx.store.recentUndoSteps(UNDO_LIST_LENGTH);
  });
  // The list can get shorter under the pointer, when the button or Ctrl/Cmd+Z undoes a step
  const count = $derived(Math.min(marked + 1, steps.length));

  const hover = new HoverIntent(show, () => {
    // Used with the keyboard, it stays until Escape or a choice
    if (!list?.contains(list.ownerDocument.activeElement)) close();
  });
  $effect(() => () => hover.cancel());

  function show() {
    if (!open) marked = -1;
    open = true;
  }

  function close() {
    hover.cancel();
    // The focus would be lost with the list
    if (list?.contains(list.ownerDocument.activeElement)) button?.focus();
    open = false;
  }

  function choose(step: UndoStep) {
    close();
    void ctx.undoThrough(step);
  }

  function openActivity() {
    close();
    ctx.setSection("activity");
  }

  async function onButtonKey(ev: KeyboardEvent) {
    if (ev.key !== "ArrowDown" || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    // Not for the board, where ↓ selects the next task
    ev.preventDefault();
    ev.stopPropagation();
    show();
    await tick();
    list?.querySelector<HTMLElement>("button")?.focus();
  }

  function onListKey(ev: KeyboardEvent) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === "Tab") {
      // As in a menu: Tab goes on from the button
      close();
      return;
    }
    // The board's keys (Space, N, …) don't act while the list has the focus
    ev.stopPropagation();
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    ev.preventDefault();
    const items = [...(list?.querySelectorAll<HTMLElement>("button") ?? [])];
    const at = items.indexOf(ev.target as HTMLElement);
    items[(at + (ev.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  }
</script>

<button
  bind:this={button}
  class="qx-btn qx-undo-btn"
  class:qx-collapsible={collapsible}
  aria-haspopup="menu"
  aria-expanded={open}
  onclick={() => void ctx.doUndo()}
  onkeydown={onButtonKey}
  {@attach tooltip(title, { placement: "top" })}
  {@attach hover.follow(true)}
  {@attach longPress(show)}
><span class="qx-btn-ic" {@attach icon("undo-2")}></span><span class="qx-btn-label">{tr("view.undo")}</span></button>
{#if open && button}
  <div
    bind:this={list}
    class="qx-popover qx-undo-list"
    role="menu"
    tabindex="-1"
    aria-labelledby="{uid}-head"
    onkeydown={onListKey}
    onpointerleave={() => (marked = -1)}
    {@attach hover.follow(false)}
    {@attach placeBelow(button, close)}
  >
    <div class="qx-undo-list-head" id="{uid}-head">{count > 0 ? tr("view.undoLast", { count }) : tr("view.undoRecent")}</div>
    {#each steps as step, i (step)}
      <button
        class="qx-undo-item"
        class:is-marked={i < count}
        role="menuitem"
        tabindex="-1"
        onpointerenter={() => (marked = i)}
        onfocus={() => (marked = i)}
        onclick={() => choose(step)}
      ><span class="qx-undo-item-label">{sentence(step.label)}</span></button>
    {/each}
    {#if ctx.section !== "activity"}
      <button class="qx-undo-activity" role="menuitem" tabindex="-1" onpointerenter={() => (marked = -1)} onfocus={() => (marked = -1)} onclick={openActivity}>
        <span class="qx-btn-ic" {@attach icon("history")}></span><span>{tr("view.undoInActivity")}</span>
      </button>
    {/if}
  </div>
{/if}

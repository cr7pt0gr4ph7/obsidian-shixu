<script lang="ts">
  // The "What now?" screen: one suggested task on a calm layer over the whole view, with the reason it was picked,
  // its time, note and subtasks, the answers "Done", "Not now", "Later today" and "Open", focus, the hint chips, and
  // the detail drawer opened from it. The board below stays as it was.
  import { untrack } from "svelte";
  import { tr } from "../../i18n";
  import { taskTime, timeLabel } from "../../duration";
  import { listColorClass, listColorVar } from "../../store";
  import { icon, longPress, tooltip } from "../attach";
  import { withShortcut } from "../shortcuts";
  import type { ShixuViewContext } from "../context.svelte";
  import LinkedText from "../LinkedText.svelte";
  import FocusChip from "../header/FocusChip.svelte";
  import TaskDetail from "../task/TaskDetail.svelte";
  import { openTaskMenu } from "../task/row";
  import { toggleComplete } from "../task/actions";
  import { hintLabel, TIME_HINTS, whyLine } from "../../whatNow";
  import {
    closeWhatNow,
    keepShown,
    setWhatNowHint,
    whatNowDone,
    whatNowDoToday,
    whatNowFocus,
    whatNowNext,
    whatNowOpen,
    whatNowPull,
    whatNowSkip,
    whatNowStartOver,
    whatNowUndo,
    whatNowView,
  } from "./screen";

  // @tg: implements:: [[openspec:what-now#What now screen]]
  // @tg: implements:: [[openspec:what-now#What now on phones]]
  // @tg: implements:: [[decisions#What now as a layer of the view]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  // Follows the tasks, the settings, the context, the focus session and the time of day
  const view = $derived.by(() => {
    void ctx.rev;
    void ctx.clock;
    void ctx.focusRev;
    void ctx.whatNow?.shown;
    void ctx.whatNow?.hint;
    void ctx.whatNow?.done;
    void ctx.whatNow?.pulling;
    return whatNowView(ctx);
  });

  // A change of "Day's manual order" picks the suggestion again: the setting decides what comes first
  // @tg: implements:: [[openspec:settings#What now settings]]
  const manualOrder = $derived.by(() => {
    void ctx.rev;
    return ctx.store.getSettings().whatNowManualOrder;
  });
  let seenOrder = untrack(() => manualOrder);
  $effect.pre(() => {
    if (manualOrder === seenOrder) return;
    seenOrder = manualOrder;
    if (ctx.whatNow) untrack(() => (ctx.whatNow!.shown = null));
  });

  // The task shown stays until the user acts on it or it stops being a suggestion
  $effect(() => {
    keepShown(ctx, view.kind === "task" ? view.row : null);
  });

  // Copies of what is shown: the store changes tasks in place
  // @tg: implements:: [[openspec:what-now#Subtasks on the screen]]
  const shown = $derived.by(() => {
    if (view.kind !== "task") return null;
    const t = view.row.task;
    const subtasks = t.children.map((c) => ({ id: c.id, title: c.title, open: c.status === " ", actionable: ctx.store.deps.isActionable(c) }));
    const open = subtasks.filter((c) => c.open);
    return {
      id: t.id,
      title: t.title,
      list: view.row.list.name,
      color: ctx.store.colorOf(view.row.list.name),
      why: whyLine(view.reasons),
      time: timeLabel(taskTime(t)),
      clock: t.time,
      note: t.note.join("\n"),
      open,
      next: open.find((c) => c.actionable)?.id ?? null,
      completed: subtasks.filter((c) => !c.open),
      unscheduled: view.unscheduled,
    };
  });

  // @tg: implements:: [[openspec:what-now#Context chips]]
  // @tg: implements:: [[decisions#Context chips are the sidebar's choice]]
  const contexts = $derived.by(() => {
    void ctx.rev;
    return ctx.orderedContexts().map((c) => c.context);
  });
  const choice = $derived.by(() => {
    void ctx.rev;
    return ctx.activeChoice();
  });

  // A session or break exists: its time and buttons take the place of "Start focus"
  const focusShown = $derived.by(() => {
    void ctx.focusRev;
    void ctx.focusNow;
    return !!ctx.focus?.display();
  });

  const phone = $derived(ctx.railDrawer);

  // The drawer opened from the screen
  const drawerHit = $derived.by(() => {
    void ctx.rev;
    return ctx.selectedId ? ctx.store.find(ctx.selectedId) : null;
  });
  $effect(() => {
    if (ctx.selectedId && !drawerHit) ctx.selectedId = null;
  });

  function menu(ev: MouseEvent | { x: number; y: number }) {
    if (view.kind !== "task") return;
    openTaskMenu(ctx, ev, view.row.task, view.row.list);
  }

  const emptyText = $derived.by(() => {
    if (view.kind !== "empty") return "";
    switch (view.reason) {
      case "hint":
        return tr("whatNow.emptyHint", { hint: hintLabel(ctx.whatNow?.hint ?? 0) });
      case "context":
        return tr("whatNow.emptyContext", { name: choice?.kind === "context" ? choice.name : tr("view.unassigned") });
      case "skipped":
        return tr("whatNow.emptySkipped");
      case "blocked":
        return tr("whatNow.emptyBlocked");
      default:
        return tr("whatNow.emptyNothing");
    }
  });
</script>

{#snippet btn(cls: string, ic: string | null, label: string, onclick: () => void, tip?: string)}
  <button class="sx-btn {cls}" {@attach tooltip(tip)} {onclick}
    >{#if ic}<span class="sx-btn-ic" {@attach icon(ic)}></span>{/if}<span class="sx-btn-label">{label}</span></button
  >
{/snippet}

<div class="sx-whatnow" class:is-phone={phone} role="dialog" aria-label={tr("whatNow.title")}>
  <div class="sx-wn-top">
    {#if phone}
      {@render btn("sx-wn-close sx-wn-back", null, tr("view.back"), () => closeWhatNow(ctx))}
    {/if}
    <div class="sx-wn-heading">{tr("whatNow.title")}</div>
    {#if !phone}
      {@render btn("sx-wn-close", "x", tr("view.close"), () => closeWhatNow(ctx), withShortcut(tr("view.close"), "Esc"))}
    {/if}
  </div>

  {#if view.kind !== "done"}
    <div class="sx-wn-chips">
      {#each TIME_HINTS as m (m)}
        <button class="sx-wn-chip sx-wn-hint" class:is-on={ctx.whatNow?.hint === m} aria-pressed={ctx.whatNow?.hint === m} onclick={() => setWhatNowHint(ctx, m)}
          >{hintLabel(m)}</button
        >
      {/each}
      {#if contexts.length}
        <span class="sx-wn-chip-sep"></span>
        {#each contexts as c (c.name)}
          {@const on = choice?.kind === "context" && choice.name === c.name}
          <button
            class="sx-wn-chip sx-wn-context {listColorClass(c.color)}"
            style:--sx-c={listColorVar(c.color)}
            class:is-on={on}
            aria-pressed={on}
            onclick={() => void ctx.setActiveContext(on ? null : { kind: "context", name: c.name })}
            ><span class="sx-wn-chip-ic" {@attach icon(c.icon)}></span>{c.name}</button
          >
        {/each}
        {#if choice?.kind === "unassigned"}
          <button class="sx-wn-chip sx-wn-context is-on" aria-pressed="true" onclick={() => void ctx.setActiveContext(null)}>{tr("view.unassigned")}</button>
        {/if}
      {/if}
    </div>
  {/if}

  <div class="sx-wn-card">
    {#if view.kind === "task" && shown}
      <div class="sx-wn-scroll">
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="sx-wn-title" oncontextmenu={(ev) => { ev.preventDefault(); menu(ev); }} {@attach longPress((pos) => menu(pos))}>
          <LinkedText text={shown.title} onOpenLink={(l) => ctx.openWikiLink(l)} />
        </div>
        <div class="sx-wn-why">{shown.why}</div>
        <div class="sx-wn-meta">
          <span class="sx-wn-list {listColorClass(shown.color)}" style:--sx-c={listColorVar(shown.color)}>{shown.list}</span>
          {#if shown.clock}<span class="sx-wn-clock">⏰ {shown.clock}</span>{/if}
          {#if shown.time}<span class="sx-wn-time" class:is-over={shown.time.over}>{shown.time.text}</span>{/if}
        </div>
        {#if shown.note}
          <div class="sx-wn-note"><LinkedText text={shown.note} onOpenLink={(l) => ctx.openWikiLink(l)} /></div>
        {/if}
        {#if shown.open.length || shown.completed.length}
          <ul class="sx-wn-subtasks">
            {#each shown.open as c (c.id)}
              <li class="sx-wn-subtask" class:is-next={c.id === shown.next}>
                <input type="checkbox" class="task-list-item-checkbox" aria-label={c.title} checked={false} onchange={() => void toggleComplete(ctx, c.id, "circle")} />
                <span class="sx-wn-subtask-title"><LinkedText text={c.title} onOpenLink={(l) => ctx.openWikiLink(l)} /></span>
                {#if c.id === shown.next}<span class="sx-wn-next">{tr("whatNow.nextStep")}</span>{/if}
              </li>
            {/each}
          </ul>
          {#if shown.completed.length}
            <button class="sx-wn-completed-toggle" aria-expanded={!!ctx.whatNow?.showCompletedSubtasks} onclick={() => ctx.whatNow && (ctx.whatNow.showCompletedSubtasks = !ctx.whatNow.showCompletedSubtasks)}
              >{tr("whatNow.completedSubtasks", { n: shown.completed.length })}</button
            >
            {#if ctx.whatNow?.showCompletedSubtasks}
              <ul class="sx-wn-subtasks is-completed">
                {#each shown.completed as c (c.id)}
                  <li class="sx-wn-subtask is-done">
                    <input type="checkbox" class="task-list-item-checkbox" aria-label={c.title} checked onchange={() => void toggleComplete(ctx, c.id, "circle")} />
                    <span class="sx-wn-subtask-title">{c.title}</span>
                  </li>
                {/each}
              </ul>
            {/if}
          {/if}
        {/if}
      </div>

      <div class="sx-wn-bottom">
        {#if !shown.unscheduled}
          <div class="sx-wn-focus">
            {#if focusShown}
              <FocusChip {ctx} ownTaskId={shown.id} />
            {:else}
              {@render btn("sx-wn-start-focus", "timer", tr("focus.startFocus"), () => void whatNowFocus(ctx), withShortcut(tr("focus.startFocus"), "F"))}
            {/if}
          </div>
        {/if}
        <div class="sx-wn-actions">
          {#if shown.unscheduled}
            {@render btn("mod-cta sx-wn-do-today", "sun", tr("whatNow.doToday"), () => void whatNowDoToday(ctx), withShortcut(tr("whatNow.doToday"), "Space"))}
            {@render btn("sx-wn-not-now", "skip-forward", tr("whatNow.notNow"), () => void whatNowSkip(ctx, false), withShortcut(tr("whatNow.notNow"), "→"))}
          {:else}
            {@render btn("mod-cta sx-wn-done", "check", tr("whatNow.done"), () => void whatNowDone(ctx), withShortcut(tr("whatNow.done"), "Space"))}
            {@render btn("sx-wn-not-now", "skip-forward", tr("whatNow.notNow"), () => void whatNowSkip(ctx, false), withShortcut(tr("whatNow.notNow"), "→"))}
            {@render btn("sx-wn-later", "clock", tr("whatNow.laterToday"), () => void whatNowSkip(ctx, true), withShortcut(tr("whatNow.laterToday"), "L"))}
          {/if}
          {@render btn("sx-wn-open", "panel-right-open", tr("whatNow.open"), () => whatNowOpen(ctx), withShortcut(tr("whatNow.open"), "Enter"))}
          <!-- svelte-ignore a11y_consider_explicit_label -->
          <button class="sx-btn sx-wn-menu" {@attach tooltip(tr("view.moreOptions"))} onclick={(ev) => menu(ev)} {@attach icon("ellipsis")}></button>
        </div>
      </div>
    {:else if view.kind === "done"}
      <div class="sx-wn-message">{tr("whatNow.doneAnother")}</div>
      <div class="sx-wn-actions">
        {@render btn("mod-cta sx-wn-next-btn", "arrow-right", tr("whatNow.next"), () => whatNowNext(ctx), withShortcut(tr("whatNow.next"), "Enter"))}
        {@render btn("sx-wn-enough", null, tr("whatNow.enough"), () => closeWhatNow(ctx))}
        {@render btn("sx-wn-undo", "undo-2", tr("view.undo"), () => void whatNowUndo(ctx), withShortcut(tr("view.undo"), "Mod+Z"))}
      </div>
    {:else if view.kind === "empty"}
      <div class="sx-wn-message">{emptyText}</div>
      <div class="sx-wn-actions">
        {#if view.reason === "hint"}
          {@render btn("sx-wn-any-length", null, tr("whatNow.anyLength"), () => setWhatNowHint(ctx, null))}
        {:else if view.reason === "context"}
          {@render btn("sx-wn-all-contexts", null, tr("whatNow.allContexts"), () => void ctx.setActiveContext(null))}
        {:else if view.reason === "skipped"}
          {@render btn("sx-wn-start-over", null, tr("whatNow.startOver"), () => void whatNowStartOver(ctx))}
        {/if}
        {#if view.canPull}
          {@render btn("sx-wn-pull", "archive", tr("whatNow.pull"), () => whatNowPull(ctx))}
        {/if}
        {@render btn("sx-wn-close-empty", null, tr("view.close"), () => closeWhatNow(ctx), withShortcut(tr("view.close"), "Esc"))}
      </div>
    {/if}
  </div>

  {#if drawerHit}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="sx-drawer-backdrop" onclick={() => ctx.closeDetail()}></div>
    {#key drawerHit.task.id}
      <TaskDetail {ctx} list={drawerHit.list} task={drawerHit.task} />
    {/key}
  {/if}
</div>

<script lang="ts">
  // Left navigation sidebar: sections, contexts, favorites, drag-sortable lists and tags, with collapsible groups
  import { untrack } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import { AddTaskModal } from "#obsidian-plugin/view/modals/addTask";
  import { footSections, sectionEntry, sectionGroups, type Section } from "#obsidian-plugin/view/sections";
  import { extensions } from "#obsidian-plugin/extensions/index";
  import { guarded } from "#obsidian-plugin/extensions/guard";
  import ExtensionContent from "#obsidian-plugin/extensions/ExtensionContent.svelte";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, swipeClose } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { applyRailAnchor } from "./rail";
  import { holdToggle } from "./holdToggle";
  import { railKeys } from "./keys";
  import { myDayDrop } from "./railDrag";

  // @tg: implements:: [[openspec:sidebar#Sidebar header]] {reviewed: "fp:26bd1b2a137f"}
  let { ctx }: { ctx: QxViewContext } = $props();
  let railEl: HTMLElement;
  const uid = $props.id();

  const info = $derived.by(() => {
    void ctx.rev;
    const groups = sectionGroups();
    return {
      groups,
      foot: footSections(),
      counts: new Map(groups.flatMap((g) => g.items).map((s) => [s.id, guarded(s, () => s.count?.(ctx) ?? null, null)])),
      sidebarGroups: extensions().all("sidebar-group"),
    };
  });

  // Keep the entry recorded by anchorRailRow at its screen position after the sidebar changed
  $effect(() => {
    void ctx.rev;
    untrack(() => applyRailAnchor(ctx, railEl));
  });

  function addTask() {
    new AddTaskModal(ctx.app, ctx.store, {
      defaultList: ctx.activeListName || ctx.lastAddList,
      onDone: (l) => (ctx.lastAddList = l),
    }).open();
  }

  // @tg: implements:: [[openspec:sidebar#Section entries and counts]] {reviewed: "fp:26bd1b2a137f"}
  async function openSection(key: Section) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.mobileNavOpen = false;
    ctx.setSection(key);
  }

  // @tg: implements:: [[openspec:sidebar#Activity button]]
  async function openFootSection(key: Section) {
    const wasDrawer = ctx.mobileNavOpen;
    await openSection(key);
    // The drawer of narrow views closed with the focus in it
    if (wasDrawer) ctx.contentEl.focus({ preventScroll: true });
  }

  // @tg: implements:: [[openspec:sidebar#Settings button]] {reviewed: "fp:26bd1b2a137f"}
  function openSettings() {
    ctx.mobileNavOpen = false;
    ctx.openSettings();
  }

  function closeDrawer() {
    ctx.mobileNavOpen = false;
  }
</script>

<div class="qx-rail" class:is-mobile-open={ctx.mobileNavOpen} bind:this={railEl} {@attach ctx.mobileNavOpen && swipeClose("left", closeDrawer)} {@attach railKeys(ctx)} {@attach holdToggle(ctx)}>
  <div class="qx-logo">
    <span class="qx-logo-icon" {@attach icon("calendar-check")}></span>
    <span class="qx-logo-text">{tr("common.pluginName")}</span>
    <IconButton class="qx-logo-add" icon="plus" tip={tr("common.newTask")} onclick={addTask} />
  </div>

  {#each info.groups as g (g.key)}
    <div class="qx-rail-group">{g.label}</div>
    {#each g.items as s (s.id)}
      {@const cnt = info.counts.get(s.id)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="qx-rail-item" class:is-active={ctx.section === s.id} role="link" tabindex="0" aria-current={ctx.section === s.id ? "page" : undefined} aria-labelledby="{uid}-{s.id} {uid}-{s.id}-n" onclick={() => openSection(s.id)} {@attach s.id === "day" && myDayDrop(ctx)}>
        <div class="qx-rail-left">
          <span class="qx-rail-icon" {@attach icon(s.icon)}></span>
          <span class="qx-rail-label" id="{uid}-{s.id}">{guarded(s, () => s.label(), s.id)}</span>
        </div>
        {#if cnt}<span class="qx-rail-badge" id="{uid}-{s.id}-n">{cnt}</span>{/if}
      </div>
    {/each}
  {/each}

  {#each info.sidebarGroups as g (g.id)}
    <ExtensionContent {ctx} extension={g} content={g.content} />
  {/each}

  <!-- "Activity" and the gear, which opens this plugin's settings page (sticky at the bottom, always visible however long the list is) -->
  <div class="qx-rail-spacer"></div>
  <div class="qx-rail-foot">
    {#each info.foot as s (s.id)}
      <IconButton
        class={[`qx-rail-foot-btn qx-rail-${s.id}`, { "is-active": sectionEntry(ctx.section)?.id === s.id }]}
        icon={s.icon}
        tip={guarded(s, () => s.label(), s.id)}
        placement="top"
        aria-current={sectionEntry(ctx.section)?.id === s.id ? "page" : undefined}
        onclick={() => openFootSection(s.id)}
      />
    {/each}
    <IconButton class="qx-rail-foot-btn qx-rail-settings" icon="settings" tip={tr("view.openSettings")} placement="top" onclick={openSettings} />
  </div>
</div>

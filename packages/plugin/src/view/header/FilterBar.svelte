<script lang="ts">
  // Filter bar below the header: quick filters for the list boards, the matrix filters, or pills for the active filters and search
  import { sameTag } from "@quiet-tasks/task-parser/text/tags";
  import { reportNav } from "#obsidian-plugin/view/hints/report";
  import { tr } from "@quiet-tasks/i18n";
  import {
    anyFilterActive,
    clearAllFilters,
    filterLabel,
    hasFilter,
    QUICK_FILTERS,
    removeFilter,
    type QuickFilter,
    type ViewFilter,
  } from "#obsidian-plugin/view/filters";
  import { icon, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import QuadFilterBar from "#obsidian-plugin/view/boards/QuadFilterBar.svelte";
  import { contextFilterLabel, sameContextChoice, type ContextChoice, type ContextFilter } from "@quiet-tasks/task-views/contexts";
  import { isHistorySection } from "#obsidian-plugin/view/sections";
  import { openListNameMenu } from "#obsidian-plugin/view/task/listNameMenu";
  import { openTagChipMenu } from "#obsidian-plugin/view/task/tagMenu";

  let { ctx }: { ctx: QxViewContext } = $props();

  // The matrix's filters: in "Matrix", and in the Matrix layout of "All" or a list
  const matrix = $derived.by(() => {
    void ctx.rev;
    return ctx.matrixShown();
  });
  // The "Favorites" list filter only makes sense in the "All" view
  const filters = $derived(QUICK_FILTERS.filter((f) => f.key !== "favorites" || ctx.section === "all"));
  const current = $derived<QuickFilter>(ctx.quickFilter === "favorites" && ctx.section !== "all" ? "all" : ctx.quickFilter);
  const tags = $derived.by(() => {
    void ctx.rev;
    return ctx.allTags().slice(0, 8);
  });
  // "All" ends with the contexts, in the order of "My contexts", and "Unassigned"; the chosen ones are marked
  const contexts = $derived.by(() => {
    void ctx.rev;
    if (ctx.section !== "all") return [];
    const chosen = ctx.chosenContexts();
    const item = (key: string, label: string, choice: ContextChoice) => ({ key, label, choice, filter: chosen.find((f) => sameContextChoice(f, choice)) });
    const items = ctx.orderedContexts().map(({ context: c }) => item(`context:${c.name}`, c.name, { kind: "context", name: c.name }));
    if (!items.length) return [];
    items.push(item("unassigned", tr("view.unassigned"), { kind: "unassigned" }));
    return items;
  });
  // The chosen contexts and "Unassigned", for the pills that remove them; none where "All" shows its context pills
  // @tg: implements:: [[openspec:contexts#Pill of the chosen context]]
  const chosenContexts = $derived.by(() => {
    void ctx.rev;
    if (ctx.section === "all" && !matrix) return [];
    return ctx.chosenContexts();
  });
  // Active filters without a tag pill of their own in the list boards' bar
  const extraFilters = $derived(
    ctx.filters.filter((f) => f.kind !== "tag" || f.negated || !tags.some((item) => sameTag(item.tag, f.value)))
  );

  // The matrix's tag selector shows the first tag filtered for; pills show the other filters
  // @tg: implements:: [[openspec:main-view#Filter pills]]
  const matrixExtra = $derived.by(() => {
    void ctx.rev;
    const active = ctx.activeTag;
    const selected = active !== null && ctx.allTags().some((item) => sameTag(item.tag, active)) ? active : null;
    return ctx.filters.filter((f) => f.kind !== "tag" || f.negated || selected === null || !sameTag(f.value, selected));
  });

  // @tg: implements:: [[openspec:list-boards#Quick filters]] {reviewed: "fp:39687d596084"}
  function setQuick(key: QuickFilter) {
    ctx.quickFilter = key;
    ctx.activeTag = null;
    ctx.render();
  }

  /** A quick filter is highlighted whenever it narrows the board, also next to a tag or list filter; "All" only when nothing does */
  // @tg: implements:: [[openspec:list-boards#Quick filters]]
  const quickActive = (key: QuickFilter) => current === key && (key !== "all" || !ctx.filters.length);

  // @tg: implements:: [[openspec:list-boards#Tag pills]] {reviewed: "fp:39687d596084"}
  function toggleTag(tag: string) {
    const f: ViewFilter = { kind: "tag", value: tag, negated: false };
    if (hasFilter(ctx, f)) removeFilter(ctx, f);
    else {
      reportNav(ctx, "tag", tag, "filterbar");
      ctx.activeTag = tag;
    }
    ctx.render();
  }

  // @tg: implements:: [[openspec:contexts#Context pills in All]] {reviewed: "fp:39687d596084"}
  function toggleContext(choice: ContextChoice) {
    void ctx.clickContextPill(choice);
  }

  /** What a click on the pill of a chosen context does: the only one clears the choice, one of several is taken out */
  const contextPillTip = (f: ContextFilter) => (ctx.chosenContexts().length > 1 ? tr("view.removeFilterTip", { filter: contextFilterLabel(f) }) : tr("view.clearContext"));

  // @tg: implements:: [[openspec:main-view#Filter pills]] {reviewed: "fp:39687d596084"}
  function clearFilter(f: ViewFilter) {
    removeFilter(ctx, f);
    ctx.render();
  }

  /** The menu of a list's or tag's pill, as on the list name or tag of a task row; none for a goal or a list that is gone */
  // @tg: implements:: [[openspec:main-view#List pill menu]]
  // @tg: implements:: [[openspec:main-view#Tag pill menu]]
  function openPillMenu(kind: ViewFilter["kind"], value: string, at: MouseEvent | { x: number; y: number }) {
    const list = kind === "list" ? ctx.store.list(value) : undefined;
    if (!list && kind !== "tag") return;
    if ("preventDefault" in at) at.preventDefault();
    if (list) openListNameMenu(ctx, at, list);
    else openTagChipMenu(ctx, at, value);
  }

  const active = $derived(anyFilterActive(ctx));

  function clearAll() {
    clearAllFilters(ctx);
    ctx.render();
  }

  function clearQuery() {
    ctx.query = "";
    ctx.render();
  }
</script>

{#if matrix}
  <div class="qx-filterbar qx-quad-filterbar">{@render clearAllButton()}<QuadFilterBar {ctx} />{#if matrixExtra.length || chosenContexts.length}<span class="qx-filter-sep"></span>{@render contextPills()}{@render filterPills(matrixExtra)}{/if}</div>
{:else if ctx.section === "all" || ctx.section === "single-list"}
  <!-- Quick filter pills of the list boards, followed by pills for the most used tags -->
  <div class="qx-filterbar">
    {@render clearAllButton()}
    {#each filters as f (f.key)}
      <button class="qx-filter-pill" class:is-active={quickActive(f.key)} onclick={() => setQuick(f.key)}>{f.label}</button>
    {/each}
    {#if tags.length}
      <span class="qx-filter-sep"></span>
      {#each tags as item (item.tag)}
        <button
          class="qx-filter-pill qx-filter-tag"
          class:is-active={hasFilter(ctx, { kind: "tag", value: item.tag, negated: false })}
          {@attach tooltip(hasFilter(ctx, { kind: "tag", value: item.tag, negated: false }) ? tr("view.removeFilterTip", { filter: `#${item.tag}` }) : undefined)}
          {@attach longPress((pos) => openPillMenu("tag", item.tag, pos))}
          oncontextmenu={(ev) => openPillMenu("tag", item.tag, ev)}
          onclick={() => toggleTag(item.tag)}
        >
          <span class="qx-filter-ic" {@attach icon("hash")}></span>{item.tag}
        </button>
      {/each}
    {/if}
    {#if contexts.length}
      <span class="qx-filter-sep"></span>
      {#each contexts as item (item.key)}
        <button
          class="qx-filter-pill qx-filter-context"
          class:is-active={!!item.filter}
          class:is-negated={item.filter?.negated}
          {@attach tooltip(item.filter && contextPillTip(item.filter))}
          onclick={() => toggleContext(item.choice)}
        >
          {item.filter?.negated ? "-" : ""}<span class="qx-filter-ic" {@attach icon("shapes")}></span>{item.label}
        </button>
      {/each}
    {/if}
    {#if extraFilters.length || chosenContexts.length}
      <span class="qx-filter-sep"></span>
      {@render contextPills()}
      {@render filterPills(extraFilters)}
    {/if}
  </div>
{:else if ctx.section === "stats" ? ctx.filters.length || chosenContexts.length : ctx.section !== "memos" && ctx.section !== "goals" && !isHistorySection(ctx.section) && (ctx.query || ctx.filters.length || chosenContexts.length)}
  <!-- Removable pills for the chosen contexts, the active filters and the search query, shown on boards without their own
       filter bar ("Statistics" applies the context and the tag, list and goal filters but not the search) -->
  <div class="qx-filterbar">
    {@render clearAllButton()}
    {@render contextPills()}
    {@render filterPills(ctx.filters)}
    {#if ctx.query && ctx.section !== "stats"}
      <button class="qx-filter-pill qx-filter-query is-active" {@attach tooltip(tr("view.removeFilterTip", { filter: ctx.query }))} onclick={clearQuery}
        ><span class="qx-filter-ic" {@attach icon("search")}></span>{tr("view.queryPill", { query: ctx.query })}</button
      >
    {/if}
  </div>
{/if}

{#snippet contextPills()}
  {#each chosenContexts as f (f.kind === "context" ? `context:${f.name}` : f.kind)}
    <button class="qx-filter-pill qx-filter-context is-active" class:is-negated={f.negated} {@attach tooltip(contextPillTip(f))} onclick={() => toggleContext(f)}>{f.negated ? "-" : ""}<span class="qx-filter-ic" {@attach icon("shapes")}></span>{contextFilterLabel({ ...f, negated: false })} ×</button>
  {/each}
{/snippet}

{#snippet filterPills(list: ViewFilter[])}
  <!-- Goal pills after the tag and list pills. An icon shows what a tag or list pill filters by; the tooltip keeps the `#` -->
  {#each [...list].sort((a, b) => (a.kind === "goal" ? 1 : 0) - (b.kind === "goal" ? 1 : 0)) as f (`${f.kind}:${f.negated}:${f.value}`)}
    <button
      class="qx-filter-pill is-active"
      class:qx-filter-tag={f.kind === "tag"}
      class:qx-filter-list={f.kind === "list"}
      class:qx-filter-goal={f.kind === "goal"}
      class:is-negated={f.negated}
      {@attach tooltip(tr("view.removeFilterTip", { filter: filterLabel(f) }))}
      {@attach f.kind !== "goal" && longPress((pos) => openPillMenu(f.kind, f.value, pos))}
      oncontextmenu={(ev) => openPillMenu(f.kind, f.value, ev)}
      onclick={() => clearFilter(f)}
      >{#if f.kind === "goal"}{filterLabel(f)}{:else}{f.negated ? "-" : ""}<span class="qx-filter-ic" {@attach icon(f.kind === "tag" ? "hash" : "folder-open")}></span>{f.value}{/if} ×</button
    >
  {/each}
{/snippet}

<!-- A faint filter icon, turning into "remove filters" on hover while there is something to remove -->
{#snippet clearAllButton()}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button
    class="qx-filter-clear-all clickable-icon"
    disabled={!active}
    {@attach tooltip(active ? tr("view.removeAllFilters") : undefined)}
    onclick={clearAll}
  >
    <span class="qx-filter-clear-idle" {@attach icon("filter")}></span>
    <span class="qx-filter-clear-hover" {@attach icon("filter-x")}></span>
  </button>
{/snippet}

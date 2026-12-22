<script lang="ts">
  // Filter bar below the header: quick filters for the list boards, the matrix filters, or pills for the active filters and search
  import { reportNav } from "../hints/report";
  import { tr } from "../../i18n";
  import {
    anyFilterActive,
    clearAllFilters,
    filterLabel,
    hasFilter,
    QUICK_FILTERS,
    removeFilter,
    type QuickFilter,
    type ViewFilter,
  } from "../filters";
  import { icon, tooltip } from "../attach";
  import type { ShixuViewContext } from "../context.svelte";
  import QuadFilterBar from "../boards/QuadFilterBar.svelte";
  import type { ContextChoice } from "../../contexts";
  import { isHistorySection } from "../sections";

  let { ctx }: { ctx: ShixuViewContext } = $props();

  // The "Favorites" list filter only makes sense in the "All" view
  const filters = $derived(QUICK_FILTERS.filter((f) => f.key !== "favorites" || ctx.section === "all"));
  const current = $derived<QuickFilter>(ctx.quickFilter === "favorites" && ctx.section !== "all" ? "all" : ctx.quickFilter);
  const tags = $derived.by(() => {
    void ctx.rev;
    return ctx.allTags().slice(0, 8);
  });
  // "All" ends with the contexts, in the order of "My contexts", and "Unassigned"; one of them can be chosen
  const contexts = $derived.by(() => {
    void ctx.rev;
    if (ctx.section !== "all") return [];
    const choice = ctx.activeChoice();
    const items = ctx.orderedContexts().map(({ context: c }) => ({
      key: `context:${c.name}`,
      label: c.name,
      choice: { kind: "context", name: c.name } as ContextChoice,
      active: choice?.kind === "context" && choice.name === c.name,
    }));
    if (!items.length) return [];
    items.push({ key: "unassigned", label: tr("view.unassigned"), choice: { kind: "unassigned" }, active: choice?.kind === "unassigned" });
    return items;
  });
  // Active filters without a tag pill of their own in the list boards' bar
  const extraFilters = $derived(
    ctx.filters.filter((f) => f.kind !== "tag" || f.negated || !tags.some((item) => item.tag === f.value))
  );

  // The matrix's tag selector shows the first tag filtered for; pills show the other filters
  // @tg: implements:: [[openspec:main-view#Filter pills]]
  const matrixExtra = $derived.by(() => {
    void ctx.rev;
    const selected = ctx.allTags().some((item) => item.tag === ctx.activeTag) ? ctx.activeTag : null;
    return ctx.filters.filter((f) => f.kind !== "tag" || f.negated || f.value !== selected);
  });

  // @tg: implements:: [[openspec:list-boards#Quick filters]] {reviewed: "fp:39687d596084"}
  function setQuick(key: QuickFilter) {
    ctx.quickFilter = key;
    ctx.activeTag = null;
    ctx.render();
  }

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
  function toggleContext(item: { choice: ContextChoice; active: boolean }) {
    void ctx.setActiveContext(item.active ? null : item.choice);
  }

  // @tg: implements:: [[openspec:main-view#Filter pills]] {reviewed: "fp:39687d596084"}
  function clearFilter(f: ViewFilter) {
    removeFilter(ctx, f);
    ctx.render();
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

{#if ctx.section === "all" || ctx.section === "single-list"}
  <!-- Quick filter pills of the list boards, followed by pills for the most used tags -->
  <div class="sx-filterbar">
    {@render clearAllButton()}
    {#each filters as f (f.key)}
      <button class="sx-filter-pill" class:is-active={current === f.key && !ctx.filters.length} onclick={() => setQuick(f.key)}>{f.label}</button>
    {/each}
    {#if tags.length}
      <span class="sx-filter-sep"></span>
      {#each tags as item (item.tag)}
        <button
          class="sx-filter-pill sx-filter-tag"
          class:is-active={hasFilter(ctx, { kind: "tag", value: item.tag, negated: false })}
          {@attach tooltip(hasFilter(ctx, { kind: "tag", value: item.tag, negated: false }) ? tr("view.removeFilterTip", { filter: `#${item.tag}` }) : undefined)}
          onclick={() => toggleTag(item.tag)}
        >
          #{item.tag}
        </button>
      {/each}
    {/if}
    {#if contexts.length}
      <span class="sx-filter-sep"></span>
      {#each contexts as item (item.key)}
        <button
          class="sx-filter-pill sx-filter-context"
          class:is-active={item.active}
          {@attach tooltip(item.active ? tr("view.clearContext") : undefined)}
          onclick={() => toggleContext(item)}
        >
          {item.label}
        </button>
      {/each}
    {/if}
    {#if extraFilters.length}
      <span class="sx-filter-sep"></span>
      {@render filterPills(extraFilters)}
    {/if}
  </div>
{:else if ctx.section === "matrix"}
  <div class="sx-filterbar sx-quad-filterbar">{@render clearAllButton()}<QuadFilterBar {ctx} />{#if matrixExtra.length}<span class="sx-filter-sep"></span>{@render filterPills(matrixExtra)}{/if}</div>
{:else if ctx.section === "stats" ? ctx.filters.length : ctx.section !== "memos" && ctx.section !== "goals" && !isHistorySection(ctx.section) && (ctx.query || ctx.filters.length)}
  <!-- Removable pills for the active filters and search query, shown on boards without their own filter bar
       ("Statistics" applies the tag, list and goal filters but not the search) -->
  <div class="sx-filterbar">
    {@render clearAllButton()}
    {@render filterPills(ctx.filters)}
    {#if ctx.query && ctx.section !== "stats"}
      <button class="sx-filter-pill is-active" {@attach tooltip(tr("view.removeFilterTip", { filter: ctx.query }))} onclick={clearQuery}>{tr("view.queryPill", { query: ctx.query })}</button>
    {/if}
  </div>
{/if}

{#snippet filterPills(list: ViewFilter[])}
  <!-- Goal pills after the tag and list pills -->
  {#each [...list].sort((a, b) => (a.kind === "goal" ? 1 : 0) - (b.kind === "goal" ? 1 : 0)) as f (`${f.kind}:${f.negated}:${f.value}`)}
    <button
      class="sx-filter-pill is-active"
      class:sx-filter-tag={f.kind === "tag"}
      class:sx-filter-list={f.kind === "list"}
      class:sx-filter-goal={f.kind === "goal"}
      class:is-negated={f.negated}
      {@attach tooltip(tr("view.removeFilterTip", { filter: filterLabel(f) }))}
      onclick={() => clearFilter(f)}>{filterLabel(f)} ×</button
    >
  {/each}
{/snippet}

<!-- A faint filter icon, turning into "remove filters" on hover while there is something to remove -->
{#snippet clearAllButton()}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button
    class="sx-filter-clear-all clickable-icon"
    disabled={!active}
    {@attach tooltip(active ? tr("view.removeAllFilters") : undefined)}
    onclick={clearAll}
  >
    <span class="sx-filter-clear-idle" {@attach icon("filter")}></span>
    <span class="sx-filter-clear-hover" {@attach icon("filter-x")}></span>
  </button>
{/snippet}

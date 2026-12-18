<script lang="ts">
  // Filter bar below the header: quick filters for the list boards, the matrix filters, or pills for an active tag or search
  import { tr } from "../../i18n";
  import { QUICK_FILTERS, type QuickFilter } from "../filters";
  import type { ShixuViewContext } from "../context.svelte";
  import QuadFilterBar from "../boards/QuadFilterBar.svelte";

  let { ctx }: { ctx: ShixuViewContext } = $props();

  // The "Favorites" list filter only makes sense in the "All" view
  const filters = $derived(QUICK_FILTERS.filter((f) => f.key !== "favorites" || ctx.section === "list"));
  const current = $derived<QuickFilter>(ctx.quickFilter === "favorites" && ctx.section !== "list" ? "all" : ctx.quickFilter);
  const tags = $derived.by(() => {
    void ctx.rev;
    return ctx.store.allTags().slice(0, 8);
  });

  // @tg: implements:: [[openspec:list-boards#Quick filters]]
  function setQuick(key: QuickFilter) {
    ctx.quickFilter = key;
    ctx.activeTag = null;
    ctx.render();
  }

  // @tg: implements:: [[openspec:list-boards#Tag pills]]
  function toggleTag(tag: string) {
    ctx.activeTag = ctx.activeTag === tag ? null : tag;
    ctx.render();
  }

  function clearTag() {
    ctx.activeTag = null;
    ctx.render();
  }

  function clearQuery() {
    ctx.query = "";
    ctx.render();
  }
</script>

{#if ctx.section === "list" || ctx.section === "single-list"}
  <!-- Quick filter pills of the list boards, followed by pills for the most used tags -->
  <div class="sx-filterbar">
    {#each filters as f (f.key)}
      <button class="sx-filter-pill" class:is-active={current === f.key && !ctx.activeTag} onclick={() => setQuick(f.key)}>{f.label}</button>
    {/each}
    {#if tags.length}
      <span class="sx-filter-sep"></span>
      {#each tags as item (item.tag)}
        <button class="sx-filter-pill sx-filter-tag" class:is-active={ctx.activeTag === item.tag} onclick={() => toggleTag(item.tag)}>
          #{item.tag}
        </button>
      {/each}
    {/if}
  </div>
{:else if ctx.section === "quadrant"}
  <div class="sx-filterbar sx-quad-filterbar"><QuadFilterBar {ctx} /></div>
{:else if ctx.section !== "memo" && ctx.section !== "stats" && (ctx.query || ctx.activeTag)}
  <!-- Removable pills for the active tag and search query, shown on boards without their own filter bar -->
  <div class="sx-filterbar">
    {#if ctx.activeTag}
      <button class="sx-filter-pill sx-filter-tag is-active" onclick={clearTag}>#{ctx.activeTag} ×</button>
    {/if}
    {#if ctx.query}
      <button class="sx-filter-pill is-active" onclick={clearQuery}>{tr("view.queryPill", { query: ctx.query })}</button>
    {/if}
  </div>
{/if}

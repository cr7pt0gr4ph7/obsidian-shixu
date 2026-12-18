<script lang="ts">
  // Sidebar search box: typing only filters the corresponding lists / tags area, keeping the input focused
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import SearchBox from "../header/SearchBox.svelte";

  // @tg: implements:: [[openspec:sidebar#Sidebar search]]
  let { ctx, key }: { ctx: ShixuViewContext; key: "lists" | "tags" } = $props();
  const state = $derived(ctx.railSearch[key]);

  function onkeydown(ev: KeyboardEvent) {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopPropagation();
    state.open = false;
    state.query = "";
  }
</script>

{#if state.open}
  <SearchBox
    value={state.query}
    onChange={(v) => (state.query = v)}
    mobileOpen={ctx.mobileSearchOpen}
    class="sx-rail-search"
    railSearch={key}
    placeholder={key === "lists" ? tr("view.searchLists") : tr("view.searchTags")}
    {onkeydown}
  />
{/if}

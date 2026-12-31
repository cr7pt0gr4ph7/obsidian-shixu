<script lang="ts" generics="T">
  // A section of search results below the board's cards ("Matches in other views", "Matching lists"): a header with the
  // number of results, which is a button, a compact, grayed out list, and "and N more" while not all of them are listed
  import type { Snippet } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "./context.svelte";
  import { otherMatchesListed, otherMatchesListedMore } from "./searchMatches.svelte";

  let {
    ctx,
    title,
    class: cls = "",
    rows,
    key,
    onHead,
    row,
  }: { ctx: QxViewContext; title: string; class?: string; rows: T[]; key: (r: T) => string; onHead: () => void; row: Snippet<[T]> } = $props();

  /** The board and search the matches are listed for: "and N more" lists more of them until either changes */
  const listKey = $derived(`${ctx.section}\n${ctx.query.trim().toLowerCase()}`);
  /** How many matches "and N more" made listed, and for which board and search */
  let expanded = $state<{ key: string; listed: number } | null>(null);
  const listed = $derived(
    expanded?.key === listKey ? Math.min(expanded.listed, rows.length) : otherMatchesListed(rows.length)
  );
  const shown = $derived(rows.slice(0, listed));

  /** "And N more": list 5 more matches while at least 10 are left, otherwise all of them */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  // @tg: implements:: [[openspec:main-view#Matching lists]] {confidence: partial}
  function listMore() {
    expanded = { key: listKey, listed: otherMatchesListedMore(listed, rows.length) };
  }
</script>

{#if rows.length}
  <section class={["qx-other-matches", cls]} aria-label={title}>
    <button class="qx-other-matches-head" onclick={onHead}>
      <span>{title}</span>
      <span class="qx-other-matches-count">{rows.length}</span>
    </button>
    <ul class="qx-other-matches-list">
      {#each shown as r (key(r))}
        <li>{@render row(r)}</li>
      {/each}
    </ul>
    {#if rows.length > shown.length}
      <button class="qx-other-matches-more" onclick={listMore}>{tr("view.moreMatches", { n: rows.length - shown.length })}</button>
    {/if}
  </section>
{/if}

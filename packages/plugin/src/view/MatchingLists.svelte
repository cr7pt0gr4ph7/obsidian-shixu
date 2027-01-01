<script lang="ts">
  // "Matching lists": the lists the search finds by themselves, below "Matches in other views" and in the same style.
  // Clicking a list opens it without the search; right-clicking or long-pressing it opens the list's menu. Clicking the
  // header searches "My lists" in the sidebar for the same text
  import { tr } from "@quiet-tasks/i18n";
  import { icon, longPress } from "@quiet-tasks/ui-controls/attach";
  import type { ListInfo } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "./context.svelte";
  import MatchSection from "./MatchSection.svelte";
  import { clearAllFilters } from "./filters";
  import { reportNav } from "./hints/report";
  import { openListMenu } from "./rail/menus";
  import { listOpenCount, openRailSearch } from "./rail/rail";
  import { matchingLists } from "./searchMatches.svelte";

  // @tg: implements:: [[openspec:main-view#Matching lists]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const rows = $derived.by(() => {
    void ctx.rev;
    return matchingLists(ctx).map((list) => ({ name: list.name, icon: ctx.store.iconOf(list.name), open: listOpenCount(ctx, list), list }));
  });

  /** Open a list with all of its tasks: without the search and the filters that would hide some */
  // @tg: implements:: [[openspec:main-view#Matching lists]]
  // @tg: implements:: [[decisions#A matching list opens without the search]]
  function openList(name: string) {
    reportNav(ctx, "list", name, "search");
    ctx.showList(name);
    clearAllFilters(ctx);
    ctx.render();
  }

  function openMenu(ev: MouseEvent | { x: number; y: number }, list: ListInfo) {
    if ("preventDefault" in ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    openListMenu(ctx, ev, list);
  }
</script>

<MatchSection {ctx} title={tr("view.matchingLists")} class="qx-matching-lists" {rows} key={(r) => r.name} onHead={() => void openRailSearch(ctx, "lists", ctx.query.trim())}>
  {#snippet row(r)}
    <button
      class="qx-other-match"
      data-list={r.name}
      onclick={() => openList(r.name)}
      oncontextmenu={(ev) => openMenu(ev, r.list)}
      {@attach longPress((pos) => openMenu(pos, r.list))}
    >
      <span class="qx-other-match-ic" {@attach icon(r.icon)}></span>
      <span class="qx-other-match-title">{r.name}</span>
      {#if r.open}<span class="qx-other-match-meta">{tr("view.openTaskCount", { count: r.open })}</span>{/if}
    </button>
  {/snippet}
</MatchSection>

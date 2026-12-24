<script lang="ts">
  // Sidebar "My favorites": pinned lists first, then pinned tags, each in the order they were pinned or dragged to
  import { tr } from "#obsidian-plugin/i18n";
  import type { ListInfo } from "#obsidian-plugin/tasks/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { isRailGroupCollapsed } from "./rail";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailListItem from "./RailListItem.svelte";
  import RailTagItem from "./RailTagItem.svelte";

  // @tg: implements:: [[openspec:sidebar#My favorites]] {reviewed: "fp:71077ad805de"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const fav = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    const lists = (st.pinnedLists || []).map((name) => ctx.store.lists.find((l) => l.name === name)).filter((l): l is ListInfo => !!l);
    const tagCounts = new Map(ctx.allTags().map((t) => [t.tag, t.count]));
    const tags = (st.pinnedTags || []).filter((tag) => tagCounts.has(tag)).map((tag) => ({ tag, count: tagCounts.get(tag) || 0 }));
    return { collapsed: isRailGroupCollapsed(ctx, "favorites"), lists, tags };
  });
</script>

<RailGroupHead {ctx} key="favorites" label={tr("view.myFavorites")} />
{#if !fav.collapsed}
  {#if !fav.lists.length && !fav.tags.length}
    <div class="qx-rail-empty-tag">{tr("view.noFavoritesYet")}</div>
  {:else}
    {#each fav.lists as l (l.name)}
      <RailListItem {ctx} list={l} label={l.name} depth={0} group="favorites" reorderable={false} />
    {/each}
    {#each fav.tags as t (t.tag)}
      <RailTagItem {ctx} tag={t.tag} label={t.tag} count={t.count} depth={0} group="favorites" />
    {/each}
  {/if}
{/if}

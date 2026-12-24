<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // "My lists": shows all lists flat, or as a tree by the subfolder path in the list name; filtered by the input in the search box
  import { tr } from "@quiet-tasks/i18n";
  import type { ListInfo } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { sortItems } from "#obsidian-plugin/sidebar/sort";
  import { railSearchMatches } from "./rail";
  import RailListItem from "./RailListItem.svelte";
  import RailNoMatch from "./RailNoMatch.svelte";
  import { listTitle } from "@quiet-tasks/task-store/lists/folders";

  // @tg: implements:: [[openspec:sidebar#My lists]] {reviewed: "fp:55f2fb35e97d"}
  let { ctx }: { ctx: QxViewContext } = $props();

  interface FolderNode {
    path: string;
    name: string;
    children: (FolderNode | ListInfo)[];
    folders: Map<string, FolderNode>;
  }

  const lists = $derived.by(() => {
    void ctx.rev;
    return ctx.store.lists.filter((l) => railSearchMatches(ctx, "lists", l.name));
  });
  const treeOn = $derived.by(() => {
    void ctx.rev;
    return !!ctx.store.getSettings().listTreeView;
  });
  const sort = $derived.by(() => {
    void ctx.rev;
    return ctx.store.getSettings().listSort ?? "manual";
  });
  // Open top-level tasks of a list, inside the chosen context (the number its entry shows)
  const listOpen = (l: ListInfo) => l.tasks.filter((t) => isOpenStatus(t.status) && ctx.inActiveContext(t)).length;
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  const sortedLists = $derived(sortItems(lists, sort, (l) => l.name, listOpen));

  // Build the tree in list order; within one level lists come before folders, and folders are ordered by their first list
  const root = $derived.by(() => {
    const root: FolderNode = { path: "", name: "", children: [], folders: new Map() };
    for (const l of lists) {
      let node = root;
      for (const seg of l.name.split("/").slice(0, -1)) {
        let child = node.folders.get(seg);
        if (!child) {
          child = { path: node.path ? `${node.path}/${seg}` : seg, name: seg, children: [], folders: new Map() };
          node.folders.set(seg, child);
          node.children.push(child);
        }
        node = child;
      }
      node.children.push(l);
    }
    return root;
  });

  const isFolder = (c: FolderNode | ListInfo): c is FolderNode => "folders" in c;
  // A folder counts the open tasks of every list below it; a task is in one list only, so the counts add up
  const openCount = (node: FolderNode): number => node.children.reduce((n, c) => n + (isFolder(c) ? openCount(c) : listOpen(c)), 0);
  const leafName = (l: ListInfo) => listTitle(l.name);
  // Lists before folders; each part in the chosen order (the manual one keeps the list order, folders by their first list)
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  const ordered = (node: FolderNode) => [
    ...sortItems(node.children.filter((c) => !isFolder(c)), sort, leafName, listOpen),
    ...sortItems(node.children.filter(isFolder), sort, (f) => f.name, openCount),
  ];
  const isCollapsed = (path: string) => !ctx.railSearch.lists.query && ctx.collapsedListFolders.has(path);

  // @tg: implements:: [[openspec:sidebar#List tree display]] {reviewed: "fp:55f2fb35e97d"}
  function toggleFolder(path: string) {
    if (isCollapsed(path)) ctx.collapsedListFolders.delete(path);
    else ctx.collapsedListFolders.add(path);
  }
</script>

{#snippet folder(node: FolderNode, depth: number)}
  {#each ordered(node) as child (isFolder(child) ? `f:${child.path}` : `l:${child.name}`)}
    {#if isFolder(child)}
      {@const collapsed = isCollapsed(child.path)}
      {@const cnt = openCount(child)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="qx-rail-item qx-rail-folder-item" role="button" tabindex="0" aria-expanded={!collapsed} {@attach tooltip(child.path, { placement: "right" })} onclick={() => toggleFolder(child.path)}>
        <div class="qx-rail-left" style:--qx-depth={String(depth)}>
          <span class="qx-rail-icon" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
          <span class="qx-rail-label">{child.name}</span>
        </div>
        {#if cnt > 0}<span class="qx-rail-badge">{cnt}</span>{/if}
      </div>
      {#if !collapsed}{@render folder(child, depth + 1)}{/if}
    {:else}
      <RailListItem {ctx} list={child} label={leafName(child)} {depth} reorderable={sort === "manual"} />
    {/if}
  {/each}
{/snippet}

{#if !lists.length && ctx.railSearch.lists.query}
  <RailNoMatch text={tr("view.noMatchingLists")} />
{:else if !treeOn}
  {#each sortedLists as l (l.name)}
    <RailListItem {ctx} list={l} label={l.name} depth={0} reorderable={sort === "manual"} />
  {/each}
{:else}
  {@render folder(root, 0)}
{/if}

<script lang="ts">
  // "My lists": shows all lists flat, or as a tree by the subfolder path in the list name; filtered by the input in the search box
  import { tr } from "../../i18n";
  import type { ListInfo } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import { railSearchMatches } from "./rail";
  import RailListItem from "./RailListItem.svelte";
  import RailNoMatch from "./RailNoMatch.svelte";

  // @tg: implements:: [[openspec:sidebar#My lists]] {reviewed: "fp:55f2fb35e97d"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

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
  const ordered = (node: FolderNode) => [...node.children.filter((c) => !isFolder(c)), ...node.children.filter(isFolder)];
  const openCount = (node: FolderNode): number =>
    node.children.reduce((n, c) => n + (isFolder(c) ? openCount(c) : c.tasks.filter((t) => t.status === " " && ctx.inActiveContext(t)).length), 0);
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
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="sx-rail-item sx-rail-folder-item" {@attach tooltip(child.path, { placement: "right" })} onclick={() => toggleFolder(child.path)}>
        <div class="sx-rail-left" style:--sx-depth={String(depth)}>
          <span class="sx-rail-icon" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
          <span class="sx-rail-label">{child.name}</span>
        </div>
        {#if cnt > 0}<span class="sx-rail-badge">{cnt}</span>{/if}
      </div>
      {#if !collapsed}{@render folder(child, depth + 1)}{/if}
    {:else}
      <RailListItem {ctx} list={child} label={child.name.slice(child.name.lastIndexOf("/") + 1)} {depth} />
    {/if}
  {/each}
{/snippet}

{#if !lists.length && ctx.railSearch.lists.query}
  <RailNoMatch text={tr("view.noMatchingLists")} />
{:else if !treeOn}
  {#each lists as l (l.name)}
    <RailListItem {ctx} list={l} label={l.name} depth={0} />
  {/each}
{:else}
  {@render folder(root, 0)}
{/if}

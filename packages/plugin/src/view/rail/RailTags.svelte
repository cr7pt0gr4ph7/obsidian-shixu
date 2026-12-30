<script lang="ts">
  // "Tags": shown flat or as a tree, filtered by the input in the search box
  import { tagKey } from "@quiet-tasks/task-parser/text/tags";
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { sortItems } from "@quiet-tasks/task-views/sidebarSort";
  import type { TaskNode } from "@quiet-tasks/task-parser/model";
  import { railSearchMatches } from "./rail";
  import RailNoMatch from "./RailNoMatch.svelte";
  import RailTagItem from "./RailTagItem.svelte";

  // @tg: implements:: [[openspec:sidebar#Tags group]] {reviewed: "fp:d3c678e009dc"}
  let { ctx }: { ctx: QxViewContext } = $props();

  interface TagNode {
    /** The path as compared (see `tagKey`) */
    path: string;
    name: string;
    /** The original tag and incomplete count when this path itself is used as a tag, otherwise null (pure group) */
    tag: string | null;
    count: number | null;
    children: Map<string, TagNode>;
  }

  const usedTags = $derived.by(() => {
    void ctx.rev;
    return ctx.allTags();
  });
  // @tg: implements:: [[openspec:sidebar#Hidden tags]]
  const allTags = $derived(ctx.withoutHiddenTags(usedTags, (t) => t.tag));
  const treeOn = $derived.by(() => {
    void ctx.rev;
    return ctx.store.getSettings().tagTreeView === true;
  });
  const sort = $derived.by(() => {
    void ctx.rev;
    return ctx.store.getSettings().tagSort ?? "count";
  });
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  const matched = $derived(
    sortItems(
      allTags.filter((t) => railSearchMatches(ctx, "tags", t.tag)),
      sort,
      (t) => t.tag,
      (t) => t.count,
      true,
    ),
  );

  /**
   * Tree display: the open tasks at or below each tag path, a task with several tags of one group counted once. The
   * number of the groups that aren't tags themselves, and the order by task count. Taken over all tags that aren't hidden, so a
   * search changes neither.
   */
  // @tg: implements:: [[openspec:sidebar#Tag tree display]] {confidence: partial}
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  const totals = $derived.by(() => {
    if (!treeOn) return null;
    void ctx.rev;
    const below = new Map<string, Set<TaskNode>>();
    for (const [tag, tasks] of ctx.withoutHiddenTags([...ctx.openTasksByTag()], ([tag]) => tag)) {
      let path = "";
      for (const seg of tagKey(tag).split("/")) {
        if (!seg) continue;
        path = path ? `${path}/${seg}` : seg;
        let set = below.get(path);
        if (!set) below.set(path, (set = new Set()));
        for (const t of tasks) set.add(t);
      }
    }
    return new Map([...below].map(([path, set]) => [path, set.size]));
  });

  /**
   * Tree display: layered by #parent/child path. In tree mode while searching, keep the parent tags
   * of matches so they still appear at their original level.
   */
  const root = $derived.by(() => {
    const tags = ctx.railSearch.tags.query
      ? allTags.filter((t) => matched.some((m) => m.tag === t.tag || tagKey(m.tag).startsWith(tagKey(t.tag).replace(/\/+$/, "") + "/")))
      : allTags;
    const spellings = ctx.store.tagSpellings();
    const root: TagNode = { path: "", name: "", tag: null, count: null, children: new Map() };
    for (const { tag, count } of tags) {
      let node = root;
      for (const seg of tag.split("/")) {
        if (!seg) continue;
        const key = tagKey(seg);
        let child = node.children.get(key);
        if (!child) {
          const path = node.path ? `${node.path}/${key}` : key;
          child = { path, name: spellings.get(path)?.split("/").at(-1) ?? seg, tag: null, count: null, children: new Map() };
          node.children.set(key, child);
        }
        node = child;
      }
      // When forms like "a/" or "a//b" equal the normalized path, keep the original tag that appeared first (with more incomplete tasks)
      if (node !== root && node.tag === null) {
        node.tag = tag;
        node.count = count;
      }
    }
    return root;
  });

  /**
   * Within one level, tags without children come first and groups with children after (consistent with the list
   * tree); each part by name, or by the open tasks at or below it (then by name)
   */
  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  const ordered = (node: TagNode) => {
    const kids = [...node.children.values()];
    const order = (nodes: TagNode[]) => sortItems(nodes, sort, (c) => c.name, (c) => totals?.get(c.path) ?? 0, true);
    return [...order(kids.filter((c) => !c.children.size)), ...order(kids.filter((c) => c.children.size))];
  };
  const isCollapsed = (path: string) => !ctx.railSearch.tags.query && ctx.collapsedTagGroups.has(path);

  // @tg: implements:: [[openspec:sidebar#Tag tree display]] {confidence: partial, reviewed: "fp:d3c678e009dc"}
  function toggleGroup(path: string) {
    if (isCollapsed(path)) ctx.collapsedTagGroups.delete(path);
    else ctx.collapsedTagGroups.add(path);
  }
</script>

{#snippet tree(node: TagNode, depth: number)}
  {#each ordered(node) as child (child.path)}
    {#if !child.children.size}
      <RailTagItem {ctx} tag={child.tag} label={child.name} count={child.count || 0} {depth} toggle={null} />
    {:else}
      {@const collapsed = isCollapsed(child.path)}
      <RailTagItem
        {ctx}
        tag={child.tag}
        label={child.name}
        count={(child.tag === null ? totals?.get(child.path) : child.count) || 0}
        {depth}
        toggle={{ collapsed, onToggle: () => toggleGroup(child.path) }}
      />
      {#if !collapsed}{@render tree(child, depth + 1)}{/if}
    {/if}
  {/each}
{/snippet}

{#if !usedTags.length}
  <div class="qx-rail-empty-tag">{tr("view.noTagsYetTypeTagIn")}</div>
{:else if !allTags.length}
  <div class="qx-rail-empty-tag">{tr("view.allTagsHidden")}</div>
{:else if !matched.length}
  <RailNoMatch text={tr("view.noMatchingTags")} />
{:else if treeOn}
  {@render tree(root, 0)}
{:else}
  {#each matched as item (item.tag)}
    <RailTagItem {ctx} tag={item.tag} label={item.tag} count={item.count} depth={0} />
  {/each}
{/if}

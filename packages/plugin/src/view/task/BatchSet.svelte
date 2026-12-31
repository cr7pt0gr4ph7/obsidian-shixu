<script lang="ts" module>
  import type { SharedEntry } from "@quiet-tasks/task-store/batchEdit";

  /**
   * What the edit does with an entry of a set: add it to every task, remove it from every task, or put `to` in its place
   * in the tasks that have it
   */
  export type SetChange = { label: string } & ({ op: "add" | "remove" } | { op: "replace"; to: string });
  /** `canAdd` false: the entry can only be removed */
  export type SetPill = SharedEntry & { canAdd?: boolean };
</script>

<script lang="ts">
  // A set field of one or several tasks (tags, goals, blockers, people): a pill per entry any task has, with the number of
  // tasks that have it unless all do, and the entries to add; the input that adds entries follows them
  import type { Snippet } from "svelte";
  import type { SvelteMap } from "svelte/reactivity";
  import { tr } from "@quiet-tasks/i18n";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";

  // @tg: implements:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks]]
  let {
    label,
    entries,
    total,
    changes,
    class: cls = "",
    editing = null,
    onEdit,
    editor,
    children,
  }: {
    /** The heading above the field; none where the dialog's title says it */
    label?: string;
    entries: SetPill[];
    /** How many tasks the field is about */
    total: number;
    changes: SvelteMap<string, SetChange>;
    class?: string;
    /** The key of the entry being edited: `editor` takes the place of its label */
    editing?: string | null;
    /** Called for a double-click on the label of an entry; one to be removed can't be edited */
    onEdit?: (key: string) => void;
    editor?: Snippet;
    children: Snippet;
  } = $props();

  const added = $derived([...changes].filter(([key, c]) => c.op === "add" && !entries.some((e) => e.key === key)));
</script>

{#snippet labelOf(key: string, name: string, editable = true)}
  {#if key === editing}
    {@render editor?.()}
  {:else if onEdit && editable}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span class="qx-batch-pill-label" ondblclick={() => onEdit(key)} {@attach tooltip(tr("view.editTagTip"), { placement: "top" })}>{name}</span>
  {:else}
    <span class="qx-batch-pill-label">{name}</span>
  {/if}
{/snippet}

{#snippet undoButton(key: string, name: string)}
  <IconButton class="qx-batch-pill-btn" icon="undo-2" tip={tr("view.batchKeep", { field: name })} placement="top" onclick={() => changes.delete(key)} />
{/snippet}

{#snippet countOf(n: number)}
  <span class="qx-batch-pill-count" {@attach tooltip(tr("view.batchCount", { n, total }), { placement: "top" })}>{n}/{total}</span>
{/snippet}

{#if label}<div class="qx-detail-label">{label}</div>{/if}
<div class="qx-detail-tags qx-field-tag-box qx-batch-set {cls}">
  {#each entries as e (e.key)}
    {@const change = changes.get(e.key)}
    {@const op = change?.op}
    <span class="qx-batch-pill" class:is-some={!op && e.count < total} class:is-added={op === "add" || op === "replace"} class:is-removed={op === "remove"} data-key={e.key}>
      {@render labelOf(e.key, change?.op === "replace" ? change.label : e.label, op !== "remove")}
      {#if op}
        {#if op === "replace" && e.count < total}{@render countOf(e.count)}{/if}
        {@render undoButton(e.key, e.label)}
      {:else}
        {#if e.count < total}
          {@render countOf(e.count)}
          {#if e.canAdd !== false}
            <IconButton class="qx-batch-pill-btn" icon="plus" tip={tr("view.batchAddToAll", { name: e.label })} placement="top" onclick={() => changes.set(e.key, { label: e.label, op: "add" })} />
          {/if}
        {/if}
        <IconButton class="qx-batch-pill-btn" icon="x" tip={tr("view.batchRemoveFromAll", { name: e.label, count: total })} placement="top" onclick={() => changes.set(e.key, { label: e.label, op: "remove" })} />
      {/if}
    </span>
  {/each}
  {#each added as [key, c] (key)}
    <span class="qx-batch-pill is-added" data-key={key}>
      {@render labelOf(key, c.label)}
      {@render undoButton(key, c.label)}
    </span>
  {/each}
  {@render children()}
</div>

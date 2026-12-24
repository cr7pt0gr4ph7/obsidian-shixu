<script lang="ts" module>
  import type { SharedEntry } from "@quiet-tasks/task-store/batchEdit";

  /** What the edit does with an entry of a set: add it to every task, or remove it from every task */
  export type SetChange = { label: string; op: "add" | "remove" };
  /** `canAdd` false: the entry can only be removed */
  export type SetPill = SharedEntry & { canAdd?: boolean };
</script>

<script lang="ts">
  // A set field of the batch details (tags, goals, blockers, people): a pill per entry any task has, with the number of
  // tasks that have it unless all do, and the entries to add; the input that adds entries follows them
  import type { Snippet } from "svelte";
  import type { SvelteMap } from "svelte/reactivity";
  import { tr } from "@quiet-tasks/i18n";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";

  // @tg: implements:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks]]
  let {
    label,
    entries,
    total,
    changes,
    class: cls = "",
    children,
  }: {
    label: string;
    entries: SetPill[];
    /** How many tasks the field is about */
    total: number;
    changes: SvelteMap<string, SetChange>;
    class?: string;
    children: Snippet;
  } = $props();

  const added = $derived([...changes].filter(([key, c]) => c.op === "add" && !entries.some((e) => e.key === key)));
</script>

{#snippet undoButton(key: string, name: string)}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="qx-batch-pill-btn" {@attach tooltip(tr("view.batchKeep", { field: name }), { placement: "top" })} onclick={() => changes.delete(key)} {@attach icon("undo-2")}></button>
{/snippet}

<div class="qx-detail-label">{label}</div>
<div class="qx-detail-tags qx-field-tag-box qx-batch-set {cls}">
  {#each entries as e (e.key)}
    {@const op = changes.get(e.key)?.op}
    <span class="qx-batch-pill" class:is-some={!op && e.count < total} class:is-added={op === "add"} class:is-removed={op === "remove"} data-key={e.key}>
      <span class="qx-batch-pill-label">{e.label}</span>
      {#if op}
        {@render undoButton(e.key, e.label)}
      {:else}
        {#if e.count < total}
          <span class="qx-batch-pill-count" {@attach tooltip(tr("view.batchCount", { n: e.count, total }), { placement: "top" })}>{e.count}/{total}</span>
          {#if e.canAdd !== false}
            <!-- svelte-ignore a11y_consider_explicit_label -->
            <button class="qx-batch-pill-btn" {@attach tooltip(tr("view.batchAddToAll", { name: e.label }), { placement: "top" })} onclick={() => changes.set(e.key, { label: e.label, op: "add" })} {@attach icon("plus")}></button>
          {/if}
        {/if}
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button class="qx-batch-pill-btn" {@attach tooltip(tr("view.batchRemoveFromAll", { name: e.label }), { placement: "top" })} onclick={() => changes.set(e.key, { label: e.label, op: "remove" })} {@attach icon("x")}></button>
      {/if}
    </span>
  {/each}
  {#each added as [key, c] (key)}
    <span class="qx-batch-pill is-added" data-key={key}>
      <span class="qx-batch-pill-label">{c.label}</span>
      {@render undoButton(key, c.label)}
    </span>
  {/each}
  {@render children()}
</div>

<script lang="ts">
  // One field of the batch details: its label, "Mixed" over an input the tasks differ in, and a button that removes the
  // value from every task or, once the field was changed, leaves it as it is after all
  import type { Snippet } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";

  // @tg: implements:: [[openspec:task-detail#Mixed fields in the batch details]]
  let {
    label,
    mixed,
    changed,
    empty = false,
    covers = true,
    onClear,
    onReset,
    children,
  }: {
    label: string;
    mixed: boolean;
    changed: boolean;
    /** The changed field removes the value from every task */
    empty?: boolean;
    /** Show "Mixed" over the input; otherwise beside the label */
    covers?: boolean;
    /** Remove the value from every task; without it the field has no empty value of its own */
    onClear?: () => void;
    onReset: () => void;
    children: Snippet;
  } = $props();

  const word = $derived(changed ? (empty ? tr("view.batchNone") : null) : mixed ? tr("view.batchMixed") : null);
  const cover = $derived(covers ? word : null);
</script>

<div class="qx-add-field-col qx-batch-field" class:is-changed={changed} class:is-covered={!!cover}>
  <span class="qx-add-field-cap">
    <span class="qx-batch-field-label">{label}</span>
    {#if word && !covers}<span class="qx-batch-field-note">{word}</span>{/if}
    {#if changed}
      <IconButton class="qx-batch-field-btn" icon="undo-2" tip={tr("view.batchKeep", { field: label })} placement="top" onclick={onReset} />
    {:else if mixed && onClear}
      <IconButton class="qx-batch-field-btn" icon="x" tip={tr("view.batchClear", { field: label })} placement="top" onclick={onClear} />
    {/if}
  </span>
  <span class="qx-batch-input">
    {@render children()}
    {#if cover}<span class="qx-batch-cover">{cover}</span>{/if}
  </span>
</div>

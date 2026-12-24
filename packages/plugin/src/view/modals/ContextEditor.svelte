<script lang="ts">
  // Content of the context dialog: the name, the color and icon, tag rows with "Include sub-tags" and a remove button, and the default list
  import { Notice, type App } from "obsidian";
  import type { Attachment } from "svelte/attachments";
  import { tr } from "@quiet-tasks/i18n";
  import { contextProblem, DEFAULT_CONTEXT_ICON, nextContextColor, saveContext, type ContextTag, type TaskContext } from "#obsidian-plugin/features/contexts/contexts";
  import { findContext } from "@quiet-tasks/task-store/contexts";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { withShortcut } from "#obsidian-plugin/view/shortcuts";
  import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import AppearancePicker from "./AppearancePicker.svelte";
  import { suggester } from "#obsidian-plugin/view/suggest/picker";

  // @tg: implements:: [[openspec:contexts#Context dialog]] {reviewed: "fp:8d9ca1663658"}
  let {
    app,
    store,
    name: original,
    onSaved,
    close,
  }: { app: App; store: TaskStore; name: string | null; onSaved: () => void | Promise<void>; close: () => void } = $props();

  // svelte-ignore state_referenced_locally
  const existing = findContext(store.getSettings().contexts, original);
  let name = $state(existing?.name ?? "");
  // svelte-ignore state_referenced_locally
  let color = $state(existing?.color ?? nextContextColor(store.getSettings().contexts || []));
  // svelte-ignore state_referenced_locally
  let iconId = $state(existing?.icon ?? DEFAULT_CONTEXT_ICON);
  let rows: ContextTag[] = $state(existing ? existing.tags.map((t) => ({ tag: `#${t.tag}`, includeSubtags: t.includeSubtags })) : [{ tag: "", includeSubtags: true }]);
  let nameEl: HTMLInputElement | undefined = $state();
  const suggests = new Set<TagSuggest>();

  $effect(() => {
    nameEl?.focus();
  });

  function tagInput(i: number): Attachment<HTMLInputElement> {
    return (el) => {
      // Parents of nested tags are suggested too, since a tag with "Include sub-tags" covers them
      const s = new TagSuggest(app, el, store, {
        multi: false,
        parents: true,
        // Tags of the other rows are not suggested again
        exclude: () => rows.filter((_, j) => j !== i).map((r) => r.tag.trim().replace(/^#+/, "")),
        // The suggester empties the field before calling this; when the typed text already was `#tag`, the state doesn't
        // change and Svelte wouldn't write it back, so the field is set directly too
        onPick: (tag) => {
          rows[i].tag = `#${tag}`;
          el.value = `#${tag}`;
        },
      });
      suggests.add(s);
      return () => {
        s.close();
        suggests.delete(s);
      };
    };
  }

  // ---------- Default list ----------

  // "" for none. The name of a list that doesn't exist (e.g. not synced yet) is kept until the user changes it
  // @tg: implements:: [[openspec:contexts#Default list of a context]]
  let defaultList = $state(existing?.defaultList ?? "");
  const listColor = $derived(defaultList && store.list(defaultList) ? store.colorOf(defaultList) : null);
  let listSuggest: ListSuggest | null = null;
  const listInput = suggester((el) => new ListSuggest(app, el, store, { current: () => defaultList, onPick: (name) => (defaultList = name), optional: true }), (s) => (listSuggest = s));

  /** Other contexts whose color matches `matches`, for the swatch tooltips */
  function usedBy(matches: (c: string) => boolean): string {
    const taken = (store.getSettings().contexts || []).filter((c) => c !== existing && matches(c.color)).map((c) => c.name);
    return taken.length ? tr("modal.usedBy", { takenNames: taken.join(tr("common.listSeparator")) }) : "";
  }

  function addRow() {
    rows.push({ tag: "", includeSubtags: true });
  }

  function removeRow(i: number) {
    rows.splice(i, 1);
  }

  async function save() {
    // Text typed in the list input counts if it names a list
    listSuggest?.commitText();
    const st = store.getSettings();
    const draft: TaskContext = { name, tags: rows.filter((r) => r.tag.trim().replace(/^#+/, "")), color, icon: iconId, defaultList: defaultList || undefined };
    const problem = contextProblem(st.contexts || [], draft, existing ? existing.name : null);
    if (problem) {
      if (problem.kind === "noName") new Notice(tr("view.contextNeedsName"));
      else if (problem.kind === "nameTaken") new Notice(tr("view.contextNameTaken", { name: problem.name }));
      else new Notice(tr("view.invalidContextTag", { tag: problem.tag }));
      return;
    }
    st.contexts = st.contexts || [];
    saveContext(st, draft, existing ? existing.name : null);
    close();
    await onSaved();
  }

  function onkeydown(ev: KeyboardEvent) {
    if (isImeEvent(ev) || ev.key !== "Enter") return;
    if ([...suggests].some((s) => s.consumes(ev)) || listSuggest?.consumes(ev)) return;
    ev.preventDefault();
    void save();
  }
</script>

<input class="qx-modal-input qx-context-name" type="text" placeholder={tr("view.contextName")} {@attach tooltip(tr("view.contextName"))} bind:value={name} bind:this={nameEl} {onkeydown} />

<AppearancePicker bind:color bind:iconId {usedBy} />

<div class="qx-appear-sec-title">{tr("common.tags")}</div>
<div class="qx-context-tags">
  {#each rows as row, i (i)}
    <div class="qx-context-tag-row">
      <input class="qx-modal-input qx-context-tag" type="text" placeholder="#tag" {@attach tooltip(tr("view.contextTag"), { placement: "top" })} bind:value={row.tag} {onkeydown} {@attach tagInput(i)} />
      <label class="qx-toggle qx-context-subtags">
        <input type="checkbox" role="switch" bind:checked={row.includeSubtags} />
        <span>{tr("view.includeSubtags")}</span>
      </label>
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="qx-context-tag-remove clickable-icon" {@attach tooltip(tr("view.removeContextTag"), { placement: "top" })} onclick={() => removeRow(i)} {@attach icon("x")}></button>
    </div>
  {/each}
  <button class="qx-btn qx-context-add-tag" onclick={addRow}>{tr("view.addContextTag")}</button>
</div>

<div class="qx-appear-sec-title">{tr("view.contextDefaultList")}</div>
<div class="qx-context-list-row">
  <input
    class="qx-add-field qx-context-list {listColor ? `qx-field-list ${listColorClass(listColor)}` : ''}"
    style:--qx-c={listColor ? listColorVar(listColor) : null}
    type="text"
    placeholder={tr("modal.defaultNone")}
    {@attach tooltip(tr("view.contextDefaultListTip"), { placement: "top" })}
    value={defaultList}
    {onkeydown}
    {@attach listInput}
  />
  {#if defaultList}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="qx-context-list-clear clickable-icon" {@attach tooltip(tr("view.clearContextDefaultList"), { placement: "top" })} onclick={() => (defaultList = "")} {@attach icon("x")}></button>
  {/if}
</div>

<div class="qx-modal-btns">
  <button class="qx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="qx-btn-primary" {@attach tooltip(withShortcut(tr("view.saveContext"), "Enter"), { placement: "top" })} onclick={() => void save()}>{tr("view.saveContext")}</button>
</div>

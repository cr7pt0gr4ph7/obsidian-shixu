<script lang="ts">
  // Content of the context dialog: the name, the color and icon, the tags as badges, and the default list
  import { Notice, type App } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import { contextProblem, DEFAULT_CONTEXT_ICON, nextContextColor, saveContext, type ContextTag, type TaskContext } from "@quiet-tasks/task-views/contexts";
  import { findContext } from "@quiet-tasks/task-store/contexts";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import AppearancePicker from "./AppearancePicker.svelte";
  import ContextTags from "./ContextTags.svelte";
  import TitleIcon from "./TitleIcon.svelte";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";

  // @tg: implements:: [[openspec:contexts#Context dialog]] {reviewed: "fp:8d9ca1663658"}
  let {
    app,
    store,
    name: original,
    titleEl,
    onSaved,
    close,
  }: { app: App; store: TaskStore; name: string | null; titleEl: HTMLElement; onSaved: () => void | Promise<void>; close: () => void } = $props();

  // svelte-ignore state_referenced_locally
  const existing = findContext(store.getSettings().contexts, original);
  let name = $state(existing?.name ?? "");
  // svelte-ignore state_referenced_locally
  let color = $state(existing?.color ?? nextContextColor(store.getSettings().contexts || []));
  // svelte-ignore state_referenced_locally
  let iconId = $state(existing?.icon ?? DEFAULT_CONTEXT_ICON);
  let tags: ContextTag[] = $state(existing ? existing.tags.map((t) => ({ ...t })) : []);
  let tagField: ReturnType<typeof ContextTags>;
  let nameEl: HTMLInputElement | undefined = $state();

  $effect(() => {
    nameEl?.focus();
  });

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

  async function save() {
    // A tag typed but not entered yet counts too
    if (!tagField.commitText()) return;
    // Text typed in the list input counts if it names a list
    listSuggest?.commitText();
    const st = store.getSettings();
    const draft: TaskContext = { name, tags, color, icon: iconId, defaultList: defaultList || undefined };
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
    if (listSuggest?.consumes(ev)) return;
    ev.preventDefault();
    void save();
  }
</script>

{#if existing}<TitleIcon {titleEl} {color} {iconId} />{/if}

<input class="qx-modal-input qx-context-name" type="text" placeholder={tr("view.contextName")} {@attach tooltip(tr("view.contextName"))} bind:value={name} bind:this={nameEl} {onkeydown} />

<AppearancePicker bind:color bind:iconId {usedBy} />

<div class="qx-appear-sec-title">{tr("common.tags")}</div>
<ContextTags bind:this={tagField} bind:tags {app} {store} {onkeydown} />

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
    <IconButton class="qx-context-list-clear clickable-icon" icon="x" tip={tr("view.clearContextDefaultList")} placement="top" onclick={() => (defaultList = "")} />
  {/if}
</div>

<div class="qx-modal-btns">
  <button class="qx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="qx-btn-primary" {@attach tooltip(withShortcut(tr("view.saveContext"), "Enter"), { placement: "top" })} onclick={() => void save()}>{tr("view.saveContext")}</button>
</div>

<script lang="ts">
  // Content of the "Modify tags" dialog: the tags of the tasks and an input that adds one. Nothing changes until "Apply"
  import type { App, Scope } from "obsidian";
  import { SvelteMap } from "svelte/reactivity";
  import { tr } from "@quiet-tasks/i18n";
  import type { SetEdit } from "@quiet-tasks/task-store/batchEdit";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";
  import { titleText } from "#obsidian-plugin/features/external-apps/tasks";
  import type { TaskStore } from "#obsidian-plugin/store";
  import type { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import type { SetChange } from "#obsidian-plugin/view/task/BatchSet.svelte";
  import BatchTags from "#obsidian-plugin/view/task/BatchTags.svelte";
  import { setEdit } from "#obsidian-plugin/view/task/setChanges";

  // @tg: implements:: [[openspec:task-detail#Modify tags dialog]]
  let {
    app,
    store,
    ids,
    scope,
    close,
    onApply,
  }: {
    app: App;
    store: TaskStore;
    ids: string[];
    /** The dialog's key scope */
    scope: Scope;
    close: () => void;
    onApply: (tags: SetEdit) => void;
  } = $props();

  // The store changes tasks in place: look them up again on every update
  let rev = $state(0);
  $effect(() => {
    const ref = store.on("update", () => rev++);
    return () => store.offref(ref);
  });
  const hits = $derived.by(() => {
    void rev;
    return ids.map((id) => store.find(id)).filter((h) => !!h);
  });
  $effect(() => {
    if (!hits.length) close();
  });
  const titles = $derived(hits.map((h) => titleText(h.task.title)));

  const changes = new SvelteMap<string, SetChange>();
  let tags: ReturnType<typeof BatchTags>;
  /** Text in the input counts as a change: "Apply" takes it over */
  let typed = $state(false);

  function apply() {
    if (!tags.commitText()) return;
    typed = false;
    if (!changes.size) return;
    const edit = setEdit(changes);
    close();
    onApply(edit);
  }

  // Obsidian's keymap handles keys before element listeners: claim Ctrl/Cmd+Enter in the scope of the dialog, and in that
  // of an open suggestion list
  function registerModEnter(s: { close?(): void; scope: Scope } | null) {
    s?.scope.register(["Mod"], "Enter", (ev: KeyboardEvent) => {
      if (isImeEvent(ev)) return;
      s.close?.();
      apply();
      return false;
    });
  }
  // svelte-ignore state_referenced_locally
  registerModEnter({ scope });

  /** Enter in the empty input applies */
  function onkeydown(ev: KeyboardEvent) {
    if (ev.key !== "Enter" || ev.defaultPrevented || isImeEvent(ev) || !(ev.target instanceof HTMLInputElement)) return;
    ev.preventDefault();
    apply();
  }
  function onTyped(ev: Event) {
    if (ev.target instanceof HTMLInputElement) typed = !!ev.target.value.trim();
  }
</script>

<div class="qx-batch-names" {@attach tooltip(titles.join("\n"), { placement: "bottom" })}>{titles.join(tr("common.listSeparator"))}</div>
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div {onkeydown} oninput={onTyped} onfocusout={onTyped}>
  <BatchTags bind:this={tags} {app} {store} {hits} {changes} attach={(make) => suggester<TagSuggest>(make, registerModEnter)} />
</div>
<div class="qx-modal-btns">
  <button class="qx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="qx-btn-primary" disabled={!changes.size && !typed} {@attach tooltip(withShortcut(tr("modal.apply"), "Mod+Enter"), { placement: "top" })} onclick={apply}>{tr("modal.apply")}</button>
</div>

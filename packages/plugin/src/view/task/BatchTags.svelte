<script lang="ts">
  // The tags of one or several tasks as a set field (`BatchSet`), with an input that suggests existing tags. It only
  // collects the changes; the batch details and the "Modify tags" dialog apply them
  import { sameTag, tagKey } from "@quiet-tasks/task-parser/text/tags";
  import type { App } from "obsidian";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { tr } from "@quiet-tasks/i18n";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import { sharedEntries } from "@quiet-tasks/task-store/batchEdit";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import TagEdit from "#obsidian-plugin/view/controls/TagEdit.svelte";
  import BatchSet from "./BatchSet.svelte";
  import { typedTag } from "./fields";
  import { addEntry, covered, type SetChanges } from "./setChanges";

  let {
    app,
    store,
    hits,
    changes,
    label,
    attach,
  }: {
    app: App;
    store: TaskStore;
    hits: TaskHit[];
    changes: SetChanges;
    label?: string;
    /** Gives the input the suggester that `make` builds for it */
    attach: (make: (el: HTMLInputElement) => TagSuggest) => Attachment<HTMLInputElement>;
  } = $props();

  let inputEl: HTMLInputElement;
  let suggest: TagSuggest | null = null;
  // One entry per tag, whatever its case, in the spelling the sidebar shows
  const entries = $derived.by(() => {
    const spellings = store.tagSpellings();
    return sharedEntries(hits, (h) => (h.task.tags || []).map((x) => spellings.get(tagKey(x)) ?? x).map((x) => ({ key: x, label: `#${x}` })));
  });

  /** The names that tags every task has are changed to: the tasks have these too */
  const renamed = () =>
    entries.flatMap((e) => {
      const c = changes.get(e.key);
      return c?.op === "replace" && e.count === hits.length ? [c.to] : [];
    });

  function add(raw: string): boolean {
    const clean = typedTag(raw);
    if (clean && !renamed().some((x) => sameTag(x, clean))) {
      const tag = [...entries.map((e) => e.key), ...changes.keys()].find((k) => sameTag(k, clean)) ?? clean;
      addEntry(entries, changes, tag, `#${tag}`, hits.length);
    }
    return clean !== null;
  }

  // ---------- Editing a tag in its pill ----------

  /** The key of the tag being edited */
  let editing = $state<string | null>(null);
  let editor = $state<ReturnType<typeof TagEdit>>();
  /** The edited tag as its pill shows it */
  const shownTag = $derived.by(() => {
    const c = editing === null ? undefined : changes.get(editing);
    return c?.op === "replace" ? c.to : (editing ?? "");
  });

  function edited(to: string | null, byKey: boolean) {
    const key = editing;
    editing = null;
    if (key !== null && to) rename(key, to);
    if (byKey) inputEl.focus();
  }

  /** A tag of the tasks gets the new name in the tasks that have it, one still to be added is added under the new name */
  function rename(key: string, to: string) {
    if (changes.get(key)?.op !== "add") {
      if (to === key) changes.delete(key);
      else changes.set(key, { label: `#${to}`, op: "replace", to });
    } else if (entries.some((e) => e.key === key)) {
      if (sameTag(key, to)) return;
      changes.set(key, { label: `#${key}`, op: "remove" });
      add(to);
    } else {
      // In its place among the added ones
      const all = [...changes];
      changes.clear();
      for (const [k, c] of all) {
        if (k === key) add(to);
        else if (!sameTag(k, to)) changes.set(k, c);
      }
    }
  }

  const exclude = () => [...[...new Set([...entries.map((e) => e.key), ...changes.keys()])].filter((k) => covered(entries, changes, k, hits.length)), ...renamed()];
  const tagInput: Attachment<HTMLInputElement> = (el) => untrack(() => attach((input) => (suggest = new TagSuggest(app, input, store, { multi: false, exclude, onPick: add })))(el));

  /** Whether there is text that `commitText` would take over */
  export const pending = (): boolean => !!inputEl.value.trim() || (editing !== null && !!editor?.changed());

  /** Take over a tag typed or edited but not entered yet; false, with a notice, when it can't be a tag */
  export function commitText(): boolean {
    if (editing !== null && editor && !editor.commit()) return false;
    if (!inputEl.value.trim()) return true;
    if (!add(inputEl.value)) return false;
    inputEl.value = "";
    return true;
  }

  /** Enter adds the typed tag, unless it belongs to the open suggestions; without text it is left to the dialog */
  function onkeydown(ev: KeyboardEvent) {
    if (ev.key !== "Enter" || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || isImeEvent(ev)) return;
    if (suggest?.consumes(ev)) ev.preventDefault();
    else if (inputEl.value.trim()) {
      ev.preventDefault();
      commitText();
    }
  }
</script>

{#snippet tagEditor()}
  <TagEdit bind:this={editor} {app} {store} tag={shownTag} {exclude} {attach} onDone={edited} />
{/snippet}

<BatchSet {label} {entries} total={hits.length} {changes} {editing} onEdit={(key) => (editing = key)} editor={tagEditor}>
  <input class="qx-tag-input" data-field="tags" type="text" placeholder={tr("view.addTag")} aria-label={tr("view.addTag")} bind:this={inputEl} {onkeydown} {@attach tagInput} />
</BatchSet>

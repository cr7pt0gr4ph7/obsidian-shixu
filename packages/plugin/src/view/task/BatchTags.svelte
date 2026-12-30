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

  function add(raw: string): boolean {
    const clean = typedTag(raw);
    if (clean) {
      const tag = [...entries.map((e) => e.key), ...changes.keys()].find((k) => sameTag(k, clean)) ?? clean;
      addEntry(entries, changes, tag, `#${tag}`, hits.length);
    }
    return clean !== null;
  }

  const exclude = () => [...new Set([...entries.map((e) => e.key), ...changes.keys()])].filter((k) => covered(entries, changes, k, hits.length));
  const tagInput: Attachment<HTMLInputElement> = (el) => untrack(() => attach((input) => (suggest = new TagSuggest(app, input, store, { multi: false, exclude, onPick: add })))(el));

  /** Take over a tag typed but not entered yet; false, with a notice, when it can't be a tag */
  export function commitText(): boolean {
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

<BatchSet {label} {entries} total={hits.length} {changes}>
  <input class="qx-tag-input" data-field="tags" type="text" placeholder={tr("view.addTag")} aria-label={tr("view.addTag")} bind:this={inputEl} {onkeydown} {@attach tagInput} />
</BatchSet>

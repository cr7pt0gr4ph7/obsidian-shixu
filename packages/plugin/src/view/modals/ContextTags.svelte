<script lang="ts">
  // The tags of a context as badges, each with an "Include sub-tags" toggle and a remove button, and an input that adds
  // one. Looks like the tag field of the "Modify tags" dialog (`BatchSet.svelte`), but edits a plain list of tags
  import { Notice, type App } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import { isValidTag, sameTag } from "@quiet-tasks/task-parser/text/tags";
  import { cleanContextTag, type ContextTag } from "@quiet-tasks/task-views/contexts";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";
  import type { TaskStore } from "#obsidian-plugin/store";
  import TagEdit from "#obsidian-plugin/view/controls/TagEdit.svelte";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";

  // @tg: implements:: [[openspec:contexts#Context dialog]]
  let {
    app,
    store,
    tags = $bindable(),
    onkeydown,
  }: {
    app: App;
    store: TaskStore;
    tags: ContextTag[];
    /** Gets the keys the input doesn't use itself, such as Enter without text */
    onkeydown: (ev: KeyboardEvent) => void;
  } = $props();

  let inputEl: HTMLInputElement;
  let suggest: TagSuggest | null = null;

  /** Add a tag with its sub-tags; one the context already has stays as it is */
  function add(tag: string) {
    if (!tags.some((t) => t.tag.toLowerCase() === tag.toLowerCase())) tags.push({ tag, includeSubtags: true });
  }

  // Parents of nested tags are suggested too, since a tag with "Include sub-tags" covers them
  const tagInput = suggester(
    (el) => new TagSuggest(app, el, store, { multi: false, parents: true, exclude: () => tags.map((t) => t.tag), onPick: add }),
    (s) => (suggest = s)
  );

  /** The tag being edited in its badge */
  let editing = $state<string | null>(null);
  let editor = $state<ReturnType<typeof TagEdit>>();

  /** Give the edited tag its new name; if the context has that tag already, the edited one goes */
  function edited(to: string | null, byKey: boolean) {
    const i = tags.findIndex((t) => t.tag === editing);
    editing = null;
    if (to && i >= 0) {
      if (tags.some((t, j) => j !== i && sameTag(t.tag, to))) tags.splice(i, 1);
      else tags[i].tag = to;
    }
    if (byKey) inputEl.focus();
  }

  /** Take over a tag typed or edited but not entered yet; false, with a notice, when it can't be a tag */
  export function commitText(): boolean {
    if (editing !== null && editor && !editor.commit()) return false;
    const tag = cleanContextTag(inputEl.value);
    if (tag && !isValidTag(tag)) {
      new Notice(tr("view.invalidContextTag", { tag }));
      return false;
    }
    if (tag) add(tag);
    inputEl.value = "";
    return true;
  }

  /** Enter adds the typed tag, unless it belongs to the open suggestions */
  function onInputKey(ev: KeyboardEvent) {
    const enter = ev.key === "Enter" && !isImeEvent(ev);
    if (enter && suggest?.consumes(ev)) return;
    if (enter && !ev.ctrlKey && !ev.metaKey && inputEl.value.trim()) {
      ev.preventDefault();
      commitText();
    } else onkeydown(ev);
  }
</script>

<div class="qx-detail-tags qx-field-tag-box qx-batch-set">
  {#each tags as t, i (t.tag)}
    <span class="qx-batch-pill" data-key={t.tag}>
      {#if t.tag === editing}
        <TagEdit bind:this={editor} {app} {store} tag={t.tag} parents exclude={() => tags.map((x) => x.tag)} onDone={edited} />
      {:else}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <span class="qx-batch-pill-label" ondblclick={() => (editing = t.tag)} {@attach tooltip(tr("view.editTagTip"), { placement: "top" })}>#{t.tag}</span>
      {/if}{#if t.includeSubtags}<span class="qx-context-tag-sub" aria-hidden="true">/…</span>{/if}
      <IconButton
        class="qx-batch-pill-btn qx-context-subtags {t.includeSubtags ? 'is-on' : ''}"
        icon="diagram-flow-vertical"
        tip={tr("view.includeSubtags")}
        placement="top"
        aria-pressed={t.includeSubtags}
        onclick={() => (t.includeSubtags = !t.includeSubtags)}
      />
      <IconButton class="qx-batch-pill-btn" icon="x" tip={tr("view.batchRemoveFromAll", { name: `#${t.tag}`, count: 1 })} placement="top" onclick={() => tags.splice(i, 1)} />
    </span>
  {/each}
  <input class="qx-tag-input" type="text" placeholder={tr("view.addTag")} aria-label={tr("view.addTag")} bind:this={inputEl} onkeydown={onInputKey} {@attach tagInput} />
</div>

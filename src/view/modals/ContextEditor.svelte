<script lang="ts">
  // Content of the context dialog: the name, the color and icon, and tag rows with "Include sub-tags" and a remove button
  import { Notice, type App } from "obsidian";
  import type { Attachment } from "svelte/attachments";
  import { tr } from "../../i18n";
  import { contextProblem, DEFAULT_CONTEXT_ICON, findContext, nextContextColor, saveContext, type ContextTag, type TaskContext } from "../../contexts";
  import type { TaskStore } from "../../store";
  import { isImeEvent } from "../ime";
  import { withShortcut } from "../shortcuts";
  import { TagSuggest } from "../suggest/tag";
  import { icon, tooltip } from "../attach";
  import AppearancePicker from "./AppearancePicker.svelte";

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
    const st = store.getSettings();
    const draft: TaskContext = { name, tags: rows.filter((r) => r.tag.trim().replace(/^#+/, "")), color, icon: iconId };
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
    if ([...suggests].some((s) => s.consumes(ev))) return;
    ev.preventDefault();
    void save();
  }
</script>

<input class="sx-modal-input sx-context-name" type="text" placeholder={tr("view.contextName")} {@attach tooltip(tr("view.contextName"))} bind:value={name} bind:this={nameEl} {onkeydown} />

<AppearancePicker bind:color bind:iconId {usedBy} />

<div class="sx-appear-sec-title">{tr("common.tags")}</div>
<div class="sx-context-tags">
  {#each rows as row, i (i)}
    <div class="sx-context-tag-row">
      <input class="sx-modal-input sx-context-tag" type="text" placeholder="#tag" {@attach tooltip(tr("view.contextTag"), { placement: "top" })} bind:value={row.tag} {onkeydown} {@attach tagInput(i)} />
      <label class="sx-toggle sx-context-subtags">
        <input type="checkbox" role="switch" bind:checked={row.includeSubtags} />
        <span>{tr("view.includeSubtags")}</span>
      </label>
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="sx-context-tag-remove clickable-icon" {@attach tooltip(tr("view.removeContextTag"), { placement: "top" })} onclick={() => removeRow(i)} {@attach icon("x")}></button>
    </div>
  {/each}
  <button class="sx-btn sx-context-add-tag" onclick={addRow}>{tr("view.addContextTag")}</button>
</div>

<div class="sx-modal-btns">
  <button class="sx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="sx-btn-primary" {@attach tooltip(withShortcut(tr("view.saveContext"), "Enter"), { placement: "top" })} onclick={() => void save()}>{tr("view.saveContext")}</button>
</div>

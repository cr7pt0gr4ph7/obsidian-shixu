<script lang="ts">
  // The field that takes the place of a tag's name in its chip after a double-click. Enter, leaving the field or picking
  // a suggestion takes the new name over, Escape doesn't. It only reports the name; the chip's field changes the tag
  import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";
  import { Scope, type App } from "obsidian";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { tr } from "@quiet-tasks/i18n";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import { cleanTag, typedTag } from "#obsidian-plugin/view/task/fields";

  // @tg: implements:: [[openspec:task-detail#Editing a tag in its chip]]
  // @tg: implements:: [[decisions#Tags edited in their chips]]
  let {
    app,
    store,
    tag,
    parents = false,
    exclude,
    attach = suggester,
    onDone,
  }: {
    app: App;
    store: TaskStore;
    /** The tag as it is, without `#` */
    tag: string;
    /** Also suggest the parents of nested tags */
    parents?: boolean;
    /** Tags not to suggest */
    exclude: () => string[];
    /** Gives the input the suggester that `make` builds for it */
    attach?: (make: (el: HTMLInputElement) => TagSuggest) => Attachment<HTMLInputElement>;
    /** Editing ends: with the new name, or null to leave the tag as it is. `byKey`: the focus should stay in the tag field */
    onDone: (to: string | null, byKey: boolean) => void;
  } = $props();

  const labelId = $props.id();
  // svelte-ignore state_referenced_locally
  let value = $state(tag);
  let invalid = $state(false);
  let done = false;
  let suggest: TagSuggest | null = null;

  function finish(to: string | null, byKey: boolean) {
    // Removing the focused input makes it lose the focus, which would end the editing a second time
    if (done) return;
    done = true;
    onDone(to && to !== tag ? to : null, byKey);
  }

  /** Whether the text differs from the tag */
  export const changed = (): boolean => cleanTag(value) !== tag;

  /** Take the typed name over; false, with a notice, when it can't be a tag */
  export function commit(byKey = false): boolean {
    if (done) return true;
    const to = changed() ? typedTag(value) : null;
    if (changed() && to === null) {
      invalid = true;
      return false;
    }
    finish(to, byKey);
    return true;
  }

  // An invalid name stays in the field, marked, until it is corrected or given up
  function onblur() {
    const to = cleanTag(value);
    if (to && to !== tag && !isValidTag(to)) invalid = true;
    else finish(to, false);
  }

  function onkeydown(ev: KeyboardEvent) {
    if (ev.key !== "Enter" || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || isImeEvent(ev)) return;
    const forSuggestions = suggest?.consumes(ev);
    // Not the Enter that saves the panel or dialog
    ev.preventDefault();
    ev.stopPropagation();
    if (!forSuggestions) commit(true);
  }

  const tagInput: Attachment<HTMLInputElement> = (el) =>
    untrack(() => attach((input) => (suggest = new TagSuggest(app, input, store, { multi: false, parents, exclude, current: tag, existingOnly: true, onPick: (to) => finish(to, true) })))(el));

  // Obsidian's keymap handles keys before element listeners, and Escape would close the dialog: a scope of its own takes
  // it while the field has the focus. An open suggestion list puts its scope above this one
  const escapeScope: Attachment<HTMLInputElement> = (el) =>
    untrack(() => {
      const scope = new Scope();
      scope.register([], "Escape", (ev: KeyboardEvent) => {
        if (isImeEvent(ev)) return;
        finish(null, true);
        return false;
      });
      const push = () => app.keymap.pushScope(scope);
      const pop = () => app.keymap.popScope(scope);
      el.addEventListener("focus", push);
      el.addEventListener("blur", pop);
      el.focus();
      el.select();
      return () => {
        el.removeEventListener("focus", push);
        el.removeEventListener("blur", pop);
        pop();
      };
    });
</script>

<span class="qx-tag-edit" class:is-invalid={invalid}>
  <!-- Not an `aria-label`: Obsidian would show it as a tooltip, over the suggestions -->
  <span id={labelId} hidden>{tr("view.editTag", { tag: `#${tag}` })}</span>
  #<input
    class="qx-tag-edit-input"
    type="text"
    aria-labelledby={labelId}
    aria-invalid={invalid}
    style:--qx-tag-chars={value.length + 1}
    bind:value
    oninput={() => (invalid = false)}
    {onblur}
    {onkeydown}
    {@attach escapeScope}
    {@attach tagInput}
  />
</span>

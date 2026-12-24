<script lang="ts">
  // Search input with a clear button (header search and the sidebar's list / tag filters). As the header's search
  // box it reads its text as a query: it marks a term that cannot be read and names it in a line below, and while it
  // is empty and focused it lists the query operators
  import { untrack } from "svelte";
  import { tr } from "#obsidian-plugin/i18n";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { OPERATOR_LIST, SEARCH_SYNTAX_URL, operatorDescription, problemMessage, shownProblem } from "./searchQuery";

  // @tg: implements:: [[openspec:main-view#Search]] {reviewed: "fp:e0af8beac82d"}
  let {
    value,
    onChange,
    mobileOpen = false,
    placeholder = "",
    title,
    class: cls = "",
    railSearch,
    onkeydown,
    query = false,
    operators = false,
    note = "",
  }: {
    value: string;
    onChange: (v: string) => void;
    mobileOpen?: boolean;
    placeholder?: string;
    /** Tooltip of the input, e.g. naming the shortcut that focuses it */
    title?: string;
    class?: string;
    railSearch?: string;
    onkeydown?: (ev: KeyboardEvent) => void;
    /** The text is a search query: mark the first term that cannot be read and name it below the box */
    query?: boolean;
    /** List the query operators while the box is focused and empty */
    operators?: boolean;
    /** A note shown below the box while there is no problem to show */
    note?: string;
  } = $props();

  let text = $state(untrack(() => value));
  let input: HTMLInputElement;
  let focused = $state(false);
  /** Where the cursor is, for a missing value that is still being typed */
  let cursor: number | null = $state(null);
  /** An input method editor is composing a character: the text is not read until it is done */
  let composing = false;
  /** The operator list was closed with Escape; it opens again on the next focus or edit */
  let opsClosed = $state(false);
  /** The highlighted entry of the operator list (OPERATOR_LIST's index, its length for "Syntax help"), -1: none */
  let highlighted = $state(-1);

  // Follow changes from outside (e.g. Escape clears the search)
  $effect.pre(() => {
    const v = value;
    untrack(() => {
      if (text.trim() !== v) text = v;
    });
  });

  const problem = $derived(query ? shownProblem(text, focused ? cursor : null) : null);
  const opsShown = $derived(operators && focused && !opsClosed && text === "");
  const below = $derived(problem ? problemMessage(problem) : note);

  function trackCursor() {
    cursor = input.selectionStart === input.selectionEnd ? input.selectionStart : null;
  }

  // @tg: implements:: [[openspec:main-view#Search problems]]
  function onInput(ev: Event) {
    trackCursor();
    opsClosed = false;
    highlighted = -1;
    // Nothing is read while a character is being composed (the text is still the input method's)
    if (composing || (ev as InputEvent).isComposing) return;
    onChange(text.trim());
  }

  function onCompositionEnd() {
    composing = false;
    // The composed text, whether or not an input event follows
    text = input.value;
    trackCursor();
    onChange(text.trim());
  }

  function clear() {
    text = "";
    onChange("");
    input.focus();
  }

  function onMouseDown(ev: MouseEvent) {
    if (ev.target === ev.currentTarget) {
      ev.preventDefault();
      input.focus();
    }
  }

  // @tg: implements:: [[openspec:main-view#Search operator list]]
  function chooseOperator(name: string) {
    text = name + ":";
    onChange(text);
    input.focus();
    input.setSelectionRange(text.length, text.length);
    trackCursor();
  }

  function openSyntaxHelp() {
    window.open(SEARCH_SYNTAX_URL);
  }

  function choose(index: number) {
    if (index === OPERATOR_LIST.length) openSyntaxHelp();
    else chooseOperator(OPERATOR_LIST[index]);
  }

  // @tg: implements:: [[openspec:main-view#Search operator list]]
  // @tg: implements:: [[openspec:main-view#Escape key]] {confidence: partial}
  function onKey(ev: KeyboardEvent) {
    // While an input method editor is composing, Enter and the arrow keys pick its candidates
    if (!ev.isComposing && ev.key !== "Process" && opsShown) {
      const count = OPERATOR_LIST.length + 1;
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        ev.stopPropagation();
        highlighted = ev.key === "ArrowDown" ? (highlighted + 1) % count : highlighted <= 0 ? count - 1 : highlighted - 1;
        return;
      }
      if (ev.key === "Enter" && highlighted >= 0) {
        ev.preventDefault();
        ev.stopPropagation();
        choose(highlighted);
        return;
      }
      if (ev.key === "Escape") {
        // Escape closes the list first; the next one leaves the box
        ev.preventDefault();
        ev.stopPropagation();
        opsClosed = true;
        highlighted = -1;
        return;
      }
    }
    onkeydown?.(ev);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="qx-search-wrap {cls}"
  class:is-mobile-open={mobileOpen || !!value}
  class:is-invalid={!!problem}
  data-rail-search={railSearch}
  onmousedown={onMouseDown}
>
  <span class="qx-search-ic" {@attach icon("search")}></span>
  <input
    class="qx-search"
    class:is-suggesting={opsShown}
    type="text"
    {placeholder}
    {@attach tooltip(title)}
    aria-invalid={!!problem}
    bind:value={text}
    bind:this={input}
    oninput={onInput}
    onkeydown={onKey}
    onkeyup={trackCursor}
    onclick={trackCursor}
    onfocus={() => {
      focused = true;
      opsClosed = false;
      trackCursor();
    }}
    onblur={() => {
      focused = false;
      highlighted = -1;
    }}
    oncompositionstart={() => (composing = true)}
    oncompositionend={onCompositionEnd}
  />
  <button class="qx-search-clear" class:qx-hidden={!text.trim()} {@attach tooltip(tr("view.clear"))} onclick={clear}>×</button>
  {#if opsShown}
    <!-- Not a Tab stop: browsers put scrollable elements in the Tab order, and the list closes when the box loses the focus -->
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="qx-search-ops" role="listbox" tabindex="-1" aria-label={tr("query.operatorList")} onmousedown={(ev) => ev.preventDefault()}>
      {#each OPERATOR_LIST as name, i (name)}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div
          class="qx-search-op"
          class:is-selected={highlighted === i}
          role="option"
          tabindex="-1"
          aria-selected={highlighted === i}
          data-op={name}
          onmousedown={(ev) => ev.preventDefault()}
          onclick={() => chooseOperator(name)}
        >
          <span class="qx-search-op-name">{name}:</span>
          <span class="qx-search-op-desc">{operatorDescription(name)}</span>
        </div>
      {/each}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div
        class="qx-search-op qx-search-help"
        class:is-selected={highlighted === OPERATOR_LIST.length}
        role="option"
        tabindex="-1"
        aria-selected={highlighted === OPERATOR_LIST.length}
        onmousedown={(ev) => ev.preventDefault()}
        onclick={openSyntaxHelp}
      >
        {tr("query.syntaxHelp")}
      </div>
    </div>
  {:else if below}
    <div class="qx-search-below" class:is-problem={!!problem} role="status">{below}</div>
  {/if}
</div>

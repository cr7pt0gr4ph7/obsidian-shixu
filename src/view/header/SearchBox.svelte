<script lang="ts">
  // Search input with a clear button (header search and the sidebar's list / tag filters)
  import { untrack } from "svelte";
  import { tr } from "../../i18n";
  import { icon, tooltip } from "../attach";

  // @tg: implements:: [[openspec:main-view#Search]] {reviewed: "fp:2c41decec04a"}
  let {
    value,
    onChange,
    mobileOpen = false,
    placeholder = "",
    title,
    class: cls = "",
    railSearch,
    onkeydown,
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
  } = $props();

  let text = $state(untrack(() => value));
  let input: HTMLInputElement;

  // Follow changes from outside (e.g. Escape clears the search)
  $effect.pre(() => {
    const v = value;
    untrack(() => {
      if (text.trim() !== v) text = v;
    });
  });

  function onInput() {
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
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="sx-search-wrap {cls}" class:is-mobile-open={mobileOpen || !!value} data-rail-search={railSearch} onmousedown={onMouseDown}>
  <span class="sx-search-ic" {@attach icon("search")}></span>
  <input class="sx-search" type="text" {placeholder} {@attach tooltip(title)} bind:value={text} bind:this={input} oninput={onInput} {onkeydown} />
  <button class="sx-search-clear" class:sx-hidden={!text.trim()} {@attach tooltip(tr("view.clear"))} onclick={clear}>×</button>
</div>

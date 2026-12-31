<script lang="ts">
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  // Text with clickable [[wikilinks]] (task titles; rows only use it for titles that contain "[["). Where notes cannot be
  // opened, a link is only its text
  import { splitWikiLinks } from "#obsidian-plugin/parser/markdown";
  import { hostSupports } from "#obsidian-plugin/hostFeatures";
  let { text, onOpenLink }: { text: string; onOpenLink: (link: string) => void } = $props();
  const parts = $derived(splitWikiLinks(text));
</script>

{#each parts as p, i (i)}{#if p.link && hostSupports("openNotes")}<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions --><span
      class="qx-wikilink"
      {@attach tooltip(p.link)}
      onclick={(ev) => {
        ev.stopPropagation();
        onOpenLink(p.link!);
      }}>{p.text}</span
    >{:else}{p.text}{/if}{/each}

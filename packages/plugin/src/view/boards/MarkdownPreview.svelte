<script lang="ts">
  // Preview of a memo: a small Markdown subset (see parseMarkdown)
  import { parseMarkdown, type InlineToken } from "#obsidian-plugin/parser/markdown";
  // @tg: implements:: [[openspec:memos#Preview]]
  let { text }: { text: string } = $props();
  const blocks = $derived(parseMarkdown(text));
</script>

{#snippet inline(tokens: InlineToken[])}{#each tokens as t, i (i)}{#if t.kind === "code"}<code>{t.text}</code>{:else if t.kind === "strong"}<strong
        >{t.text}</strong
      >{:else if t.kind === "em"}<em>{t.text}</em>{:else}{t.text}{/if}{/each}{/snippet}

{#each blocks as b, i (i)}
  {#if b.kind === "code"}
    <pre><code>{b.text}</code></pre>
  {:else if b.kind === "space"}
    <div class="qx-md-sp"></div>
  {:else if b.kind === "heading"}
    <svelte:element this={`h${b.level}`}>{@render inline(b.inline)}</svelte:element>
  {:else if b.kind === "quote"}
    <blockquote>{@render inline(b.inline)}</blockquote>
  {:else if b.kind === "check"}
    <div class="qx-md-check" class:is-done={b.done}>
      <span class="qx-md-box">{b.done ? "☑" : "☐"}</span><span>{@render inline(b.inline)}</span>
    </div>
  {:else if b.kind === "item"}
    <div class="qx-md-li"><span class="qx-md-bullet">•</span><span>{@render inline(b.inline)}</span></div>
  {:else}
    <p>{@render inline(b.inline)}</p>
  {/if}
{/each}

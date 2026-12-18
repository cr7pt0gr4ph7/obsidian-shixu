<script lang="ts">
  /**
   * Placeholder row when the sidebar search has no results: same row structure and height as a regular entry,
   * so when it replaces the last entry, the content below doesn't jump up or down.
   * The empty .sx-rail-trail is as tall as the button area on the right of regular entries
   */
  // @tg: implements:: [[openspec:sidebar#Sidebar search results]]
  let { text }: { text: string } = $props();
</script>

<div class="sx-rail-item sx-rail-no-match">
  <div class="sx-rail-left"><span class="sx-rail-label">{text}</span></div>
  <span class="sx-rail-trail"></span>
</div>

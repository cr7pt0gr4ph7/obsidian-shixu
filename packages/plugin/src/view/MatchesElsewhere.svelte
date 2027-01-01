<script lang="ts">
  // What a search finds besides the tasks of the board, below its cards: the other tasks, then the lists
  import type { QxViewContext } from "./context.svelte";
  import MatchingLists from "./MatchingLists.svelte";
  import OtherMatches from "./OtherMatches.svelte";

  let { ctx }: { ctx: QxViewContext } = $props();
</script>

<OtherMatches {ctx} />
<MatchingLists {ctx} />

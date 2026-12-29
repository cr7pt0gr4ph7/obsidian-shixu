<script lang="ts">
  // A place that shows usage hints (the Quiet Tasks view, the "New task" dialog): registers itself with the plugin's hint
  // manager while it is mounted and shows the card the manager hands it
  import type { HintEnv, HintPlacement } from "#obsidian-plugin/features/hints/definitions";
  import { activeHints, registerHintHost } from "#obsidian-plugin/features/hints/index";
  import type { HintCardData } from "#obsidian-plugin/features/hints/manager";
  import HintCard from "./HintCard.svelte";

  /** How long "Show me" highlights the elements a hint is about (ms) */
  const PULSE_MS = 2000;

  let {
    placement,
    root,
    canShow = () => true,
    env = () => ({}),
  }: {
    placement: HintPlacement;
    /** Where "Show me" looks for the elements a hint is about */
    root: () => HTMLElement | null;
    canShow?: () => boolean;
    env?: () => HintEnv;
  } = $props();

  let card: HintCardData | null = $state(null);
  let pulseTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    const unregister = registerHintHost(placement, {
      canShow: () => canShow(),
      env: () => env(),
      show: (c) => (card = c),
      hide: () => (card = null),
    });
    return () => {
      unregister();
      if (pulseTimer !== null) clearTimeout(pulseTimer);
    };
  });

  function close(how: "got-it" | "never") {
    if (card) activeHints()?.close(card.id, how);
  }

  // @tg: implements:: [[openspec:usage-hints#Hint card]]
  function showMe() {
    const els = [...(root()?.querySelectorAll<HTMLElement>(`[data-hint-target="${card?.target}"]`) ?? [])];
    // Restart the pulse on every click: re-adding a class that is still there would not replay the animation
    for (const el of els) el.classList.remove("qx-hint-pulse");
    if (els.length) void els[0].offsetWidth;
    for (const el of els) el.classList.add("qx-hint-pulse");
    if (pulseTimer !== null) clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      pulseTimer = null;
      for (const el of els) el.classList.remove("qx-hint-pulse");
    }, PULSE_MS);
  }
</script>

{#if card}
  <div class="qx-hint-host qx-hint-in-{placement}">
    <HintCard {card} onGotIt={() => close("got-it")} onNever={() => close("never")} onShowMe={showMe} onAction={(action) => card && activeHints()?.act(card.id, action)} />
  </div>
{/if}

<script lang="ts">
  // "Goals" section: a card per active goal, ordered by the end of its period, and the collapsed "Past goals" group
  import { today } from "@quiet-tasks/utilities/dates";
  import { tr } from "@quiet-tasks/i18n";
  import { goalFigures, goalWorkItems, sortActiveGoals, sortPastGoals } from "#obsidian-plugin/features/goals/goalStats";
  import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import GoalCard from "./GoalCard.svelte";
  import { GoalDialogModal } from "./goalDialog";

  // @tg: implements:: [[openspec:goals#Goals section]]
  // @tg: implements:: [[openspec:goals#Past goals]]
  let { ctx }: { ctx: QxViewContext } = $props();

  let pastOpen = $state(false);

  const data = $derived.by(() => {
    void ctx.rev;
    const store = ctx.store;
    const items = goalWorkItems(store);
    const now = today();
    const days = store.getSettings().goalNeglectDays ?? DEFAULT_SETTINGS.goalNeglectDays;
    const q = ctx.goalQuery.trim().toLowerCase();
    const shown = store.goals.filter((g) => !q || g.name.toLowerCase().includes(q));
    const card = (goal: (typeof shown)[number]) => ({ goal, figures: goalFigures(goal, items.get(goal) ?? [], now, days) });
    return {
      any: store.goals.length > 0,
      active: sortActiveGoals(shown.filter((g) => g.state === "active")).map(card),
      past: sortPastGoals(shown.filter((g) => g.state !== "active")).map(card),
    };
  });

  function newGoal() {
    new GoalDialogModal(ctx.app, ctx.store).open();
  }
</script>

<div class="qx-goals" data-scroll-key="goals">
  {#if !data.any}
    <div class="qx-goals-empty">
      <div class="qx-goals-empty-text">{tr("goals.noGoalsYet")}</div>
      <button class="qx-btn-primary qx-goals-new" onclick={newGoal}>{tr("goals.newGoal")}</button>
    </div>
  {:else}
    {#if !data.active.length && !data.past.length}<Empty text={tr("history.noMatches")} icon="search" />{/if}
    {#each data.active as c (c.goal.path)}
      <GoalCard {ctx} goal={c.goal} figures={c.figures} />
    {/each}
    {#if data.past.length}
      <div class="qx-goals-past">
        <button class="qx-goals-past-toggle" aria-expanded={pastOpen} onclick={() => (pastOpen = !pastOpen)}
          ><span class="qx-done-chev" {@attach icon(pastOpen ? "chevron-down" : "chevron-right")}></span><span>{tr("goals.pastGoals", { count: data.past.length })}</span></button
        >
        {#if pastOpen}
          {#each data.past as c (c.goal.path)}
            <GoalCard {ctx} goal={c.goal} figures={c.figures} past />
          {/each}
        {/if}
      </div>
    {/if}
  {/if}
</div>

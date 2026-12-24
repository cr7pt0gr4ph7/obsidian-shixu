<script lang="ts" module>
  /** A pill of the goal picker: a goal link with the name it shows */
  export interface GoalPill {
    key: string;
    name: string;
    /** Dimmed: a reached, dropped or unknown goal */
    dim: boolean;
    tip?: string;
  }
</script>

<script lang="ts">
  // "Goals" pills with a `×` each and an input with goal suggestions and "New goal" (drawer, "New task", list dialog)
  import type { App } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import type { Goal } from "@quiet-tasks/task-store/goals";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import RemovablePill from "@quiet-tasks/ui-controls/RemovablePill.svelte";
  import { GoalSuggest } from "#obsidian-plugin/view/suggest/goal";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";

  // @tg: implements:: [[openspec:goals#Goals in the drawer]]
  let {
    app,
    store,
    pills,
    chosen,
    onAdd,
    onRemove,
    onOpen,
    onSuggest,
  }: {
    app: App;
    store: TaskStore;
    pills: GoalPill[];
    /** The goals already chosen, which are not suggested */
    chosen: () => Goal[];
    onAdd: (goal: Goal) => void;
    onRemove: (key: string) => void;
    /** Click on a pill's name: open the goal note */
    onOpen?: (key: string) => void;
    /** Gets the suggester, e.g. to register more keys in its scope */
    onSuggest?: (s: GoalSuggest) => void;
  } = $props();

  const goalInput = suggester(
    (el) => new GoalSuggest(app, el, store, { chosen: () => chosen(), onPick: (g) => onAdd(g) }),
    (s) => s && onSuggest?.(s)
  );
</script>

<div class="qx-goal-picker qx-field-tag-box">
  {#each pills as p (p.key)}
    <RemovablePill
      class={["qx-goal-pill", { "is-dim": p.dim }]}
      label="◎ {p.name}"
      labelClass={["qx-goal-pill-name", { "is-link": !!onOpen }]}
      onOpen={onOpen && (() => onOpen(p.key))}
      removeClass="qx-goal-rm"
      removeTip={tr("goals.removeGoal")}
      onRemove={() => onRemove(p.key)}
      {@attach tooltip(p.tip)}
    />
  {/each}
  <input class="qx-goal-input" type="text" placeholder={tr("goals.addGoal")} data-focus-key="goal-input" {@attach goalInput} />
</div>

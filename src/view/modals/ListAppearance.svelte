<script lang="ts">
  // Content of the list dialog: live preview, the color and icon picker, then the list's defaults for new tasks
  import type { Attachment } from "svelte/attachments";
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { listColorClass, listColorVar, type ListPropertyChanges, type TaskStore } from "../../store";
  import { tagsOfInput, WEEKDAYS } from "../../listDefaults";
  import AppearancePicker from "./AppearancePicker.svelte";
  import PillGroup from "../controls/PillGroup.svelte";
  import { TagSuggest } from "../suggest/tag";
  import { icon, tooltip } from "../attach";
  import { colorName } from "./modals";
  import type { Goal } from "../../goals";
  import GoalPicker from "../controls/GoalPicker.svelte";
  import { chosenGoalChips } from "../goalChips";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]] {reviewed: "fp:18cab98000f1"}
  let { store, listName, close }: { store: TaskStore; listName: string; close: () => void } = $props();

  // What the dialog opened with: "Apply" saves only the values that differ from these
  // svelte-ignore state_referenced_locally
  const initial = { color: store.colorOf(listName), icon: store.iconOf(listName), ...store.listDefaults(listName) };

  let color = $state(initial.color);
  let iconId = $state(initial.icon);

  /** Lists other than this one whose color matches `matches` */
  function usedBy(matches: (c: string) => boolean): string {
    const taken = store.lists.filter((l) => l.name !== listName && matches(store.colorOf(l.name))).map((l) => l.name);
    return taken.length ? tr("modal.usedBy", { takenNames: taken.join(tr("common.listSeparator")) }) : "";
  }

  // The goals the list is linked to; written into the list file's frontmatter on "Apply", as one undo step
  // @tg: implements:: [[openspec:task-lists#Goals in the list dialog]]
  // svelte-ignore state_referenced_locally
  let goals: Goal[] = $state(store.listGoals(listName));

  // ---------- Defaults for new tasks ----------

  /** The label of a canonical default date (see `parseDefaultDate`) */
  function dateLabel(date: string): string {
    if (date === "today") return tr("common.today");
    if (date === "tomorrow") return tr("common.tomorrow");
    if (date === "monday") return tr("modal.nextMonday");
    const wd = (WEEKDAYS as readonly string[]).indexOf(date);
    if (wd >= 0) return tr("modal.defaultWeekdays", { returnObjects: true })[wd];
    const m = /^in (\d+) days$/.exec(date);
    return m ? (Number(m[1]) === 2 ? tr("common.in2Days") : tr("modal.defaultInDays", { count: Number(m[1]) })) : date;
  }

  // @tg: implements:: [[openspec:task-lists#List defaults in the list dialog]]
  const PRESET_DATES: (string | null)[] = [null, "today", "tomorrow", "in 2 days", "monday"];
  // A valid date the pills don't offer is shown as one more pill, so it can be kept
  const dates = initial.date && !PRESET_DATES.includes(initial.date) ? [...PRESET_DATES, initial.date] : PRESET_DATES;
  const datePills = dates.map((d) => ({ label: d ? dateLabel(d) : tr("modal.defaultNone") }));
  let defaultDate: string | null = $state(initial.date);

  let tagEl: HTMLInputElement | undefined = $state();
  let tagSuggest: TagSuggest | null = null;
  const tagInput: Attachment<HTMLInputElement> = (el) => {
    tagSuggest = new TagSuggest(store.app, el, store, { multi: true });
    return () => {
      tagSuggest?.close();
      tagSuggest = null;
    };
  };

  async function apply() {
    await store.setListGoals(listName, goals);
    const changes: ListPropertyChanges = {};
    if (color !== initial.color) changes.color = color;
    if (iconId !== initial.icon) changes.icon = iconId;
    if (defaultDate !== initial.date) changes.defaultDate = defaultDate;
    const tags = tagsOfInput(tagEl?.value ?? "");
    if (tags.join(" ") !== initial.tags.join(" ")) changes.defaultTags = tags;
    if (Object.keys(changes).length) await store.saveListProperties(listName, changes);
    close();
  }
</script>

<div class="sx-appear-preview">
  <div class="sx-appear-badge {listColorClass(color)}" style:--sx-c={listColorVar(color)} {@attach icon(iconId)}></div>
  <div class="sx-appear-info">
    <div class="sx-appear-name">{listName}</div>
    <div class="sx-appear-sub">{tr("modal.colorLabel", { color: colorName(color) })}</div>
  </div>
</div>

<AppearancePicker bind:color bind:iconId {usedBy} />

<div class="sx-add-sec sx-appear-goals">
  <div class="sx-add-sec-lbl">{tr("goals.goals")}</div>
  <GoalPicker
    app={store.app}
    {store}
    pills={chosenGoalChips(goals)}
    chosen={() => goals}
    onAdd={(g) => {
      if (!goals.includes(g)) goals = [...goals, g];
    }}
    onRemove={(key) => (goals = goals.filter((g) => g.path !== key))}
  />
</div>

<div class="sx-appear-defaults">
  <div class="sx-appear-sec-title sx-appear-defaults-title">{tr("modal.newTasks")}</div>
  <div class="sx-appear-sec-title">{tr("modal.defaultDate")}</div>
  <PillGroup class="sx-add-pills sx-appear-default-date" pills={datePills} selected={dates.indexOf(defaultDate)} onSelect={(i) => (defaultDate = dates[i])} />
  <div class="sx-appear-sec-title">{tr("modal.defaultTags")}</div>
  <input
    class="sx-add-field sx-add-tag-inp sx-field-tag sx-appear-default-tags"
    type="text"
    placeholder={tr("modal.tagPlaceholder")}
    value={initial.tags.map((t) => `#${t}`).join(" ")}
    bind:this={tagEl}
    {@attach tagInput}
  />
</div>

<div class="sx-modal-btns">
  <button class="sx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="sx-btn-primary" onclick={() => void apply()}>{tr("modal.apply")}</button>
</div>

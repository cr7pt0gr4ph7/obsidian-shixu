<script lang="ts">
  // Content of the list dialog: the name, live preview, the color and icon picker, the goals, then the list's defaults for new tasks
  import { tr } from "@quiet-tasks/i18n";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import type { ListPropertyChanges } from "@quiet-tasks/task-store/store";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { isCalendarDate, tagsOfInput, WEEKDAYS } from "@quiet-tasks/task-store/lists/defaults";
  import { today } from "@quiet-tasks/utilities/dates";
  import AppearancePicker from "./AppearancePicker.svelte";
  import TitleIcon from "./TitleIcon.svelte";
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { colorName } from "./modals";
  import type { Goal } from "@quiet-tasks/task-store/goals";
  import GoalPicker from "#obsidian-plugin/view/controls/GoalPicker.svelte";
  import { chosenGoalChips } from "#obsidian-plugin/view/goalChips";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]] {reviewed: "fp:18cab98000f1"}
  let {
    store,
    listName,
    titleEl,
    rename,
    close,
  }: { store: TaskStore; listName: string; titleEl: HTMLElement; rename: (to: string) => Promise<string | null>; close: () => void } = $props();

  // What the dialog opened with: "Apply" saves only the values that differ from these
  // svelte-ignore state_referenced_locally
  const initial = { color: store.colorOf(listName), icon: store.iconOf(listName), ...store.listDefaults(listName) };

  // svelte-ignore state_referenced_locally
  let name = $state(listName);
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
  // A valid value neither the pills nor the date field offers is shown as one more pill, so it can be kept
  const dates = initial.date && !isCalendarDate(initial.date) && !PRESET_DATES.includes(initial.date) ? [...PRESET_DATES, initial.date] : PRESET_DATES;
  const datePills = dates.map((d) => ({ label: d ? dateLabel(d) : tr("modal.defaultNone") }));
  let defaultDate: string | null = $state(initial.date);
  const passed = $derived(isCalendarDate(defaultDate) && defaultDate < today());

  let tagEl: HTMLInputElement | undefined = $state();
  let tagSuggest: TagSuggest | null = null;
  const tagInput = suggester((el) => new TagSuggest(store.app, el, store, { multi: true }), (s) => (tagSuggest = s));

  let applying = false;

  async function apply() {
    // A second click while the file is being renamed would look for the list under its old name
    if (applying) return;
    applying = true;
    try {
      await save();
    } finally {
      applying = false;
    }
  }

  async function save() {
    // First, so that a refused name leaves everything as it is and the dialog open
    const saved = name === listName ? listName : await rename(name);
    if (saved === null) return;
    await store.setListGoals(saved, goals);
    const changes: ListPropertyChanges = {};
    if (color !== initial.color) changes.color = color;
    // A new name can bring another default icon: the list keeps the one shown here
    if (iconId !== initial.icon || (saved !== listName && iconId !== store.iconOf(saved))) changes.icon = iconId;
    if (defaultDate !== initial.date) changes.defaultDate = defaultDate;
    const tags = tagsOfInput(tagEl?.value ?? "");
    if (tags.join(" ") !== initial.tags.join(" ")) changes.defaultTags = tags;
    if (Object.keys(changes).length) await store.saveListProperties(saved, changes);
    close();
  }

  function onNameKey(ev: KeyboardEvent) {
    if (isImeEvent(ev) || ev.key !== "Enter") return;
    ev.preventDefault();
    void apply();
  }
</script>

<TitleIcon {titleEl} {color} {iconId} />

<input class="qx-modal-input qx-list-name" type="text" placeholder={tr("view.listName")} {@attach tooltip(tr("view.listName"))} bind:value={name} onkeydown={onNameKey} />

<div class="qx-appear-preview">
  <div class="qx-appear-badge {listColorClass(color)}" style:--qx-c={listColorVar(color)} {@attach icon(iconId)}></div>
  <div class="qx-appear-info">
    <div class="qx-appear-name">{name}</div>
    <div class="qx-appear-sub">{tr("modal.colorLabel", { color: colorName(color) })}</div>
  </div>
</div>

<AppearancePicker bind:color bind:iconId {usedBy} />

<div class="qx-add-sec qx-appear-goals">
  <div class="qx-add-sec-lbl">{tr("goals.goals")}</div>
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

<div class="qx-appear-defaults">
  <div class="qx-appear-sec-title qx-appear-defaults-title">{tr("modal.newTasks")}</div>
  <div class="qx-appear-sec-title">{tr("modal.defaultDate")}</div>
  <PillGroup tip={withShortcut} class="qx-add-pills qx-appear-default-date" pills={datePills} selected={dates.indexOf(defaultDate)} onSelect={(i) => (defaultDate = dates[i])} />
  <label class="qx-appear-day-row">
    <span class="qx-add-field-cap">{tr("modal.defaultDay")}</span>
    <input
      class="qx-add-field qx-field-date qx-appear-default-day"
      type="date"
      value={isCalendarDate(defaultDate) ? defaultDate : ""}
      onchange={(ev) => {
        // A date typed halfway reads as empty; taking that over would clear the parts already typed
        if (!ev.currentTarget.validity.badInput) defaultDate = ev.currentTarget.value || null;
      }}
    />
  </label>
  {#if passed}<div class="qx-appear-day-passed">{tr("modal.defaultDayPassed")}</div>{/if}
  <div class="qx-appear-sec-title">{tr("modal.defaultTags")}</div>
  <input
    class="qx-add-field qx-add-tag-inp qx-field-tag qx-appear-default-tags"
    type="text"
    placeholder={tr("modal.tagPlaceholder")}
    value={initial.tags.map((t) => `#${t}`).join(" ")}
    bind:this={tagEl}
    {@attach tagInput}
  />
</div>

<div class="qx-modal-btns">
  <button class="qx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="qx-btn-primary" {@attach tooltip(withShortcut(tr("modal.apply"), "Enter"), { placement: "top" })} onclick={() => void apply()}>{tr("modal.apply")}</button>
</div>

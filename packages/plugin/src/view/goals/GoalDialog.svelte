<script lang="ts">
  // Content of the "New goal" / "Edit goal" dialog: name, period (none, year, quarter, month or a custom range), target and unit
  import { Notice } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import { today, pad } from "@quiet-tasks/utilities/dates";
  import { makePeriod, periodOf, type Goal, type GoalProps, type PeriodKind } from "@quiet-tasks/task-store/goals";
  import type { TaskStore } from "#obsidian-plugin/store";
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";

  // @tg: implements:: [[openspec:goals#New goal dialog]]
  let { store, goal, onCreated, close }: { store: TaskStore; goal: Goal | null; onCreated?: (goal: Goal) => void; close: () => void } = $props();

  type Kind = "none" | PeriodKind | "custom";
  const KINDS: { key: Kind; label: string }[] = [
    { key: "none", label: tr("goals.periodNone") },
    { key: "year", label: tr("goals.periodYear") },
    { key: "quarter", label: tr("goals.periodQuarter") },
    { key: "month", label: tr("goals.periodMonth") },
    { key: "custom", label: tr("goals.periodCustom") },
  ];

  // The goal only gives the initial values; a new goal starts with the current quarter
  // svelte-ignore state_referenced_locally
  const initial = goal;
  const now = today();
  const base = initial?.period ?? (initial ? null : periodOf("quarter", now));
  let kind: Kind = $state(initial ? (initial.customRange ? "custom" : (initial.period?.kind ?? "none")) : "quarter");
  const [baseYear, baseSub] = (base?.key ?? now.slice(0, 7)).split(/-Q?/).map(Number);
  let year = $state(baseYear || Number(now.slice(0, 4)));
  let quarter = $state(base?.kind === "quarter" ? baseSub : Math.floor((Number(now.slice(5, 7)) - 1) / 3) + 1);
  let month = $state(base?.kind === "month" ? baseSub : Number(now.slice(5, 7)));
  let start = $state(initial?.customRange ? (initial.start ?? "") : "");
  let end = $state(initial?.customRange ? (initial.end ?? "") : "");
  let name = $state(initial?.name ?? "");
  let target = $state(initial?.target ? String(initial.target) : "");
  let unit = $state(initial?.unit ?? "");

  const thisYear = Number(now.slice(0, 4));
  const years = $derived([...new Set([thisYear - 1, thisYear, thisYear + 1, thisYear + 2, thisYear + 3, year])].sort());

  function formProps(): GoalProps | null {
    const t = target.trim();
    if (t && !(/^\d+(?:\.\d+)?$/.test(t) && Number(t) > 0)) {
      new Notice(tr("goals.invalidTarget"));
      return null;
    }
    const period = kind === "year" ? makePeriod("year", year) : kind === "quarter" ? makePeriod("quarter", year, quarter) : kind === "month" ? makePeriod("month", year, month) : null;
    return {
      period: period?.key ?? null,
      start: kind === "custom" ? start || null : null,
      end: kind === "custom" ? end || null : null,
      target: t ? Number(t) : null,
      unit: t && unit.trim() ? unit.trim() : null,
    };
  }

  let busy = false;
  async function submit() {
    if (busy) return;
    const p = formProps();
    if (!p) return;
    if (!name.trim()) {
      new Notice(tr("goals.invalidName"));
      return;
    }
    busy = true;
    try {
      if (initial) {
        // Renamed first, so that the undo step of the other properties holds the note under its new name
        // @tg: implements:: [[openspec:goals#Renaming a goal]]
        const newName = name.trim();
        if (newName !== initial.name && !(await store.renameGoal(initial, newName))) return;
        await store.setGoalProps(store.goalByName(newName) ?? initial, p);
        close();
        return;
      }
      const created = await store.createGoal(name, p);
      if (created) {
        close();
        onCreated?.(created);
      }
    } finally {
      busy = false;
    }
  }

  function onKey(ev: KeyboardEvent) {
    if (isImeEvent(ev) || ev.key !== "Enter" || !(ev.target instanceof HTMLInputElement)) return;
    ev.preventDefault();
    void submit();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="qx-goal-form" onkeydown={onKey}>
  <input
    class="qx-modal-input qx-goal-name-input"
    type="text"
    aria-label={tr("goals.namePlaceholder")}
    placeholder={tr("goals.namePlaceholder")}
    bind:value={name}
  />

  <div class="qx-add-sec">
    <div class="qx-add-sec-lbl">{tr("goals.period")}</div>
    <PillGroup tip={withShortcut} class="qx-add-pills qx-goal-kinds" pills={KINDS.map((k) => ({ label: k.label }))} selected={KINDS.findIndex((k) => k.key === kind)} onSelect={(i) => (kind = KINDS[i].key)} />
    {#if kind === "year" || kind === "quarter" || kind === "month"}
      <div class="qx-add-row qx-goal-period-row">
        <select class="qx-add-field qx-goal-year" bind:value={year}>
          {#each years as y (y)}<option value={y}>{y}</option>{/each}
        </select>
        {#if kind === "quarter"}
          <select class="qx-add-field qx-goal-quarter" bind:value={quarter}>
            {#each [1, 2, 3, 4] as q (q)}<option value={q}>Q{q}</option>{/each}
          </select>
        {:else if kind === "month"}
          <select class="qx-add-field qx-goal-month" bind:value={month}>
            {#each [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as m (m)}<option value={m}>{pad(m)}</option>{/each}
          </select>
        {/if}
      </div>
    {:else if kind === "custom"}
      <div class="qx-add-row qx-goal-period-row">
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("goals.startDate")}</span>
          <input class="qx-add-field qx-field-date qx-goal-start" type="date" bind:value={start} />
        </div>
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("goals.endDate")}</span>
          <input class="qx-add-field qx-field-date qx-goal-end" type="date" bind:value={end} />
        </div>
      </div>
    {/if}
  </div>

  <div class="qx-add-sec">
    <div class="qx-add-sec-lbl">{tr("goals.targetOptional")}</div>
    <div class="qx-add-row">
      <input class="qx-add-field qx-goal-target" type="text" inputmode="decimal" placeholder={tr("goals.targetPlaceholder")} bind:value={target} />
      <input class="qx-add-field qx-goal-unit" type="text" placeholder={tr("goals.unitPlaceholder")} bind:value={unit} />
    </div>
  </div>

  <div class="qx-modal-btns">
    <button class="qx-btn" onclick={close}>{tr("common.cancel")}</button>
    <button class="qx-btn-primary qx-goal-submit" onclick={() => void submit()}>{initial ? tr("goals.save") : tr("goals.create")}</button>
  </div>
</div>

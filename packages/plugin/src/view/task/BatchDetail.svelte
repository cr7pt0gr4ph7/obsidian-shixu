<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // The batch details: the fields of the task details for several tasks, in the place of the detail drawer. A field the
  // tasks differ in reads "Mixed". Unlike the details of one task they save nothing while they are open: "Apply" makes all
  // changes together, closing them any other way makes none and leaves a notice that leads back to them
  import { Notice, type Scope } from "obsidian";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { SvelteMap } from "svelte/reactivity";
  import { blockerKey, goalKey, peopleOfHit, shared, sharedBlockerCandidates, sharedEntries, type BatchEdit, type NamedPerson, type Shared } from "@quiet-tasks/task-store/batchEdit";
  import { personOf } from "@quiet-tasks/task-store/blockers/dependencies";
  import { formatDuration, parseDurationInput } from "@quiet-tasks/utilities/duration";
  import type { Goal } from "@quiet-tasks/task-store/goals";
  import { tr } from "@quiet-tasks/i18n";
  import { humanRepeat } from "@quiet-tasks/task-views/dateLabels";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { icon, swipeClose, tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { BlockerSuggest, PersonSuggest } from "#obsidian-plugin/view/suggest/blocker";
  import { GoalSuggest } from "#obsidian-plugin/view/suggest/goal";
  import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
  import { batchApplyDetails } from "#obsidian-plugin/view/task/actions";
  import { showDiscardNotice, type BatchDetails, type BatchFieldName } from "#obsidian-plugin/view/task/batchDraft";
  import BatchField from "#obsidian-plugin/view/task/BatchField.svelte";
  import BatchSet, { type SetChange } from "#obsidian-plugin/view/task/BatchSet.svelte";
  import BatchTags from "#obsidian-plugin/view/task/BatchTags.svelte";
  import { addEntry, covered, keysOf, setEdit } from "#obsidian-plugin/view/task/setChanges";
  import { priorityOptions, repeatOptions, quickDateOptions } from "#obsidian-plugin/view/task/fields";
  import { keepTab } from "#obsidian-plugin/view/task/keepTab";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";

  // @tg: implements:: [[openspec:task-detail#Batch details panel]]
  // @tg: implements:: [[openspec:task-detail#Mixed fields in the batch details]]
  // @tg: implements:: [[decisions#Batch details apply at once]]
  let {
    ctx,
    details,
    close,
  }: {
    ctx: QxViewContext;
    /** Fixed: other details are another instance */
    details: BatchDetails;
    close: () => void;
  } = $props();

  // The context keeps both for good
  const { app, store } = untrack(() => ctx);
  const opened = untrack(() => details);
  const { ids, draft: initial } = opened;

  let root: HTMLElement;
  let heading: HTMLElement;

  // The store changes tasks in place: look them up again on every update, as the task details do
  let rev = $state(0);
  $effect(() => {
    const ref = store.on("update", () => rev++);
    return () => store.offref(ref);
  });
  const hits = $derived.by(() => {
    void rev;
    return ids.map((id) => store.find(id)).filter((h) => !!h);
  });
  $effect(() => {
    if (!hits.length) close();
  });
  /** Blockers and people belong to open tasks, as in the details of one task */
  const open = $derived(hits.filter((h) => isOpenStatus(h.task.status)));

  // ---------- Fields with one value ----------

  type Field = BatchFieldName;
  const FLAGS = priorityOptions();
  const flagsOf = (t: { important: boolean; urgent: boolean }) => FLAGS.findIndex((o) => o.imp === t.important && o.urg === t.urgent);

  /** What the tasks have now; no value is null */
  const now: Record<Field, Shared<string | number | null>> = $derived({
    list: shared(hits, (_t, l) => l.name),
    startDate: shared(hits, (t) => t.startDate || null),
    due: shared(hits, (t) => t.due || null),
    deadline: shared(hits, (t) => t.deadline || null),
    time: shared(hits, (t) => t.time || null),
    repeat: shared(hits, (t) => t.repeat || null),
    estimate: shared(hits, (t) => t.estimate || null),
    spent: shared(hits, (t) => t.spent || null),
    priority: shared(hits, flagsOf),
    since: shared(open.filter((h) => h.task.waiting?.length), (t) => t.since || null),
  });

  /** The fields the user changed, with the value every task gets */
  const draft = new SvelteMap<Field, string | number | null>(initial?.fields);
  /** Whether the date in `draft` comes from a quick date button */
  let quickDate = $state(initial?.quickDate ?? false);

  /** Change a field; the value all tasks have already is no change */
  function set(field: Field, value: string | number | null) {
    if (field === "due") quickDate = false;
    if (field === "startDate" && value) startCleared = false;
    if (!now[field].mixed && now[field].value === value) draft.delete(field);
    else draft.set(field, value);
  }
  const reset = (field: Field) => {
    if (field === "due") quickDate = false;
    if (field === "startDate") startCleared = false;
    draft.delete(field);
  };
  /** What a field shows: the changed value, else the one all tasks have; null for none and for "Mixed" */
  const shown = (field: Field) => (draft.has(field) ? draft.get(field)! : (now[field].value ?? null));
  const text = (field: Field) => String(shown(field) ?? "");
  /** What `BatchField` needs to know about a field */
  const about = (field: Field) => ({
    mixed: now[field].mixed,
    changed: draft.has(field),
    empty: shown(field) === null,
    onClear: () => set(field, null),
    onReset: () => reset(field),
  });

  // ---------- Dates ----------

  // The buttons chosen for the task details; "Clear" also takes the start date away, as there
  // @tg: implements:: [[openspec:task-detail#Batch details panel]]
  const quickDates = $derived.by(() => {
    void rev;
    return quickDateOptions(store.getSettings().detailDateChips);
  });
  /** "Clear" took the start date away: choosing another button, also on the way with the arrow keys, brings it back */
  let startCleared = initial?.startCleared ?? false;
  function pickDate(date: string | null) {
    if (date === null) {
      set("due", null);
      startCleared ||= !draft.has("startDate");
      set("startDate", null);
      return;
    }
    if (startCleared) reset("startDate");
    // Also when every task has this date already: like the button in the details it resets the postponed count
    draft.set("due", date);
    quickDate = true;
  }

  const pickedDate = $derived(draft.has("due") && (quickDate || draft.get("due") === null) ? quickDates.findIndex((q) => q.date === draft.get("due")) : -1);

  // ---------- Time ----------

  let invalid = false;
  function onDuration(ev: Event, field: "estimate" | "spent") {
    const el = ev.currentTarget as HTMLInputElement;
    const minutes = parseDurationInput(el.value, store.getSettings().focusLength);
    if (minutes === null) {
      invalid = true;
      new Notice(tr("view.invalidDuration"));
    } else if (minutes || shown(field) !== null) set(field, minutes || null);
    el.value = durationText(field);
  }
  const durationText = (field: "estimate" | "spent") => (shown(field) ? formatDuration(shown(field) as number) : "");

  // ---------- List ----------

  let listEl: HTMLInputElement | undefined = $state();
  const listColor = $derived(shown("list") === null ? undefined : store.colorOf(text("list")));
  const listInput = suggester((el) => new ListSuggest(app, el, store, { current: () => text("list"), onPick: (name) => set("list", name) }), (s: ListSuggest | null) => registerModEnter(s));

  // ---------- Tags, goals, blockers and people ----------

  const tags = new SvelteMap<string, SetChange>(initial?.tags);
  const goals = new SvelteMap<string, SetChange>(initial?.goals);
  const blockers = new SvelteMap<string, SetChange>(initial?.blockers);
  const people = new SvelteMap<string, SetChange>(initial?.people);
  /** The people chosen in the input, by key */
  const chosen = new Map<string, NamedPerson>(initial?.chosen);

  const goalEntries = $derived(sharedEntries(hits, (h) => store.goalLinks(h.task, h.list).map((g) => ({ key: goalKey(g), label: `◎ ${g.name}` }))).map((e) => ({ ...e, canAdd: !e.key.startsWith("?") })));
  const candidates = $derived(open.length ? sharedBlockerCandidates(store, open) : []);
  const blockerEntries = $derived(
    sharedEntries(open, (h) => store.deps.blockers(h.task).map((b) => ({ key: blockerKey(b), label: b.label }))).map((e) => ({ ...e, canAdd: candidates.some((c) => c.task.id === e.key) }))
  );
  const personPills = $derived(sharedEntries(open, (h) => peopleOfHit(store, h).map((p) => ({ key: p.key, label: p.display }))));

  const addGoal = (g: Goal) => addEntry(goalEntries, goals, g.path, `◎ ${g.name}`, hits.length);
  function addBlocker(id: string) {
    const hit = store.find(id);
    if (hit) addEntry(blockerEntries, blockers, id, hit.task.title, open.length);
  }
  /** The list the suggested people are written for; the edit writes them for the list of each task */
  const personSource = () => open[0]?.list.path ?? "";
  function addPerson(entry: string) {
    const p = { ...personOf(store, entry, personSource()), entry };
    chosen.set(p.key, p);
    addEntry(personPills, people, p.key, p.display, open.length);
  }

  type Suggest = { close(): void; consumes(ev: KeyboardEvent): boolean; scope: Scope };
  /** An input that adds entries: the suggester `make` builds for it */
  const suggests = new Map<HTMLElement, Suggest>();
  function adds(make: (el: HTMLInputElement) => Suggest): Attachment<HTMLInputElement> {
    return (el) =>
      untrack(() => {
        const s = make(el);
        registerModEnter(s);
        suggests.set(el, s);
        return () => {
          suggests.delete(el);
          s.close();
        };
      });
  }
  let tagField: ReturnType<typeof BatchTags>;
  let personSuggest: PersonSuggest | null = null;
  const goalInput = adds((el) => new GoalSuggest(app, el, store, { chosen: () => store.activeGoals().filter((g) => covered(goalEntries, goals, g.path, hits.length)), onPick: addGoal }));
  const blockerInput = adds((el) => new BlockerSuggest(app, el, store, { candidates: () => candidates.filter((c) => !covered(blockerEntries, blockers, c.task.id, open.length)), onPick: addBlocker }));
  const personInput = adds((el) => {
    // Named like the entry the suggestion compares with: a person's key is the lower-case name
    personSuggest = new PersonSuggest(app, el, store, { sourcePath: personSource, current: () => [...personPills.map((e) => e.key), ...people.keys()].filter((k) => covered(personPills, people, k, open.length)), onPick: addPerson });
    return personSuggest;
  });

  // ---------- Applying ----------

  const changed = $derived(draft.size + tags.size + goals.size + blockers.size + people.size > 0);

  /** The edit made of the changed fields only */
  function collect(): BatchEdit {
    const edit: Record<string, unknown> = {};
    for (const [field, value] of draft) {
      if (field === "priority") edit.priority = { important: FLAGS[value as number].imp, urgent: FLAGS[value as number].urg };
      else edit[field] = field === "estimate" || field === "spent" ? (value ?? 0) : value;
    }
    if (draft.has("due") && quickDate) edit.quickDate = true;
    if (tags.size) edit.tags = setEdit(tags);
    if (goals.size) edit.goals = setEdit(goals);
    if (blockers.size) edit.blockers = setEdit(blockers);
    if (people.size) {
      const known = new Map([...open.flatMap((h) => peopleOfHit(store, h)).map((p) => [p.key, p] as const), ...chosen]);
      edit.waiting = { add: keysOf(people, "add").flatMap((k) => known.get(k) ?? []), remove: keysOf(people, "remove") };
    }
    return edit as BatchEdit;
  }

  // @tg: implements:: [[openspec:task-detail#Applying the batch details]]
  function apply() {
    invalid = false;
    // A tag or name typed but not entered yet counts
    if (!tagField.commitText()) return;
    personSuggest?.commitText();
    const active = document.activeElement;
    if (active instanceof HTMLElement && root.contains(active) && active.matches("input")) active.blur();
    if (invalid || !changed) return;
    const edit = collect();
    applied = true;
    close();
    void batchApplyDetails(ctx, ids, edit);
  }

  // ---------- Closing without applying ----------

  let applied = false;
  // However the panel closes: by its buttons, a key, or because something else takes its place
  // @tg: implements:: [[openspec:task-detail#Returning to discarded batch changes]]
  $effect(() => {
    const context = untrack(() => ctx);
    const panel = root;
    const adders = () => [...panel.querySelectorAll<HTMLInputElement>("input.qx-tag-input")];
    for (const [field, value] of initial?.typed ?? []) {
      const el = adders().find((x) => x.dataset.field === field);
      if (el) el.value = value;
    }
    context.discardNotice?.hide();
    return () => {
      const typed = adders().filter((el) => el.value.trim()).map((el): [string, string] => [el.dataset.field!, el.value]);
      if (applied || !(changed || typed.length) || !ids.some((id) => store.find(id))) return;
      opened.draft = { fields: [...draft], quickDate, startCleared, tags: [...tags], goals: [...goals], blockers: [...blockers], people: [...people], chosen: [...chosen], typed };
      // Not now: while an effect is torn down, Svelte reads state as it was before. Still set: the view itself is built
      // anew, and the panel with it, or closes
      queueMicrotask(() => {
        if (context.batchDetail !== opened) showDiscardNotice(context, opened);
      });
    };
  });

  // Obsidian's keymap handles keys before element listeners: the view's Scope hands Ctrl/Cmd+Enter on to the open details,
  // and an open suggestion list has a scope of its own
  $effect.pre(() => {
    ctx.detailSaveAndClose = (markDone) => {
      if (!markDone) apply();
    };
  });
  function registerModEnter(s: { close?(): void; scope: Scope } | null) {
    s?.scope.register(["Mod"], "Enter", (ev: KeyboardEvent) => {
      if (isImeEvent(ev)) return;
      s.close?.();
      apply();
      return false;
    });
  }

  // The keys belong to the panel from the start. Not the list input: it opens its suggestions when it gains the focus
  $effect(() => heading.focus({ preventScroll: true }));

  /** Enter in a date, time or duration input applies, in an input that adds entries it adds one */
  function onkeydown(ev: KeyboardEvent) {
    if (ev.key !== "Enter" || ev.defaultPrevented || isImeEvent(ev) || ev.altKey || ev.shiftKey) return;
    const el = ev.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (!(ev.ctrlKey || ev.metaKey) && (el === listEl || suggests.has(el))) return;
    ev.preventDefault();
    apply();
  }

  const tips = {
    close: withShortcut(tr("view.close"), "Esc"),
    apply: withShortcut(tr("modal.apply"), "Mod+Enter"),
    cancel: withShortcut(tr("common.cancel"), "Esc"),
  };
</script>

{#snippet dateField(field: "startDate" | "due" | "deadline" | "time" | "since", label: string, type: "date" | "time")}
  <BatchField {label} {...about(field)}>
    <input class="qx-field-date" class:qx-field-deadline={field === "deadline"} {type} aria-label={label} data-field={field} value={text(field)} onchange={(ev) => set(field, ev.currentTarget.value || null)} />
  </BatchField>
{/snippet}

{#snippet durationField(field: "estimate" | "spent", label: string, placeholder: string)}
  <BatchField {label} {...about(field)}>
    <input class="qx-field-time" type="text" aria-label={label} data-field={field} placeholder={about(field).mixed || about(field).changed ? "" : placeholder} value={durationText(field)} onchange={(ev) => onDuration(ev, field)} />
  </BatchField>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="qx-detail qx-batch-detail" bind:this={root} {onkeydown} {@attach swipeClose("right", () => close())} {@attach keepTab}>
  <div class="qx-detail-head">
    <button class="qx-mobile-back-btn" onclick={close}>{tr("view.back")}</button>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      class="qx-detail-listpill qx-detail-list-picker {listColor ? listColorClass(listColor) : ''}"
      class:is-changed={draft.has("list")}
      style:--qx-c={listColor && listColorVar(listColor)}
      onclick={(ev) => {
        if (ev.target !== listEl) listEl?.focus();
      }}
    >
      <span class="qx-list-ic qx-list-ic-sm {listColor ? listColorClass(listColor) : ''}" style:--qx-c={listColor && listColorVar(listColor)} {@attach icon(listColor ? store.iconOf(text("list")) : "folder")}></span>
      <input
        class="qx-detail-list-input"
        type="text"
        placeholder={tr("view.batchMixed")}
        {@attach tooltip(tr("view.changeList"), { placement: "top" })}
        value={text("list")}
        bind:this={listEl}
        {@attach listInput}
      />
      {#if draft.has("list")}
        <IconButton class="qx-batch-field-btn" icon="undo-2" tip={tr("view.batchKeep", { field: tr("view.listTitle") })} placement="top" onclick={() => reset("list")} />
      {:else}
        <span class="qx-detail-list-chev" {@attach icon("chevron-down")}></span>
      {/if}
    </div>
    <IconButton class="qx-icon-btn" icon="x" tip={tips.close} onclick={close} />
  </div>

  <div class="qx-detail-body">
    <div class="qx-batch-title">
      <div class="qx-batch-heading" bind:this={heading} role="heading" aria-level={2} tabindex="-1">{tr("view.batchDetailsTitle", { count: hits.length })}</div>
      <div class="qx-batch-names" {@attach tooltip(hits.map((h) => h.task.title).join("\n"), { placement: "bottom" })}>{hits.map((h) => h.task.title).join(tr("common.listSeparator"))}</div>
    </div>

    <div class="qx-detail-sec qx-prop-group qx-prop-date">
      <div class="qx-detail-date-head"><span class="qx-detail-label">{tr("view.dateRepeat")}</span></div>
      <div class="qx-detail-row qx-detail-pair">
        {@render dateField("startDate", tr("common.startDateOptionalMultiDay"), "date")}
        {@render dateField("due", tr("common.dueDate"), "date")}
      </div>
      <div class="qx-detail-row qx-detail-pair">
        {@render dateField("deadline", tr("common.deadline"), "date")}
      </div>
      <div class="qx-detail-row qx-detail-pair">
        {@render dateField("time", tr("view.time"), "time")}
        <BatchField label={tr("view.repeat")} {...about("repeat")}>
          <select class="qx-field-repeat" aria-label={tr("view.repeat")} data-field="repeat" value={about("repeat").mixed && !draft.has("repeat") ? "mixed" : text("repeat")} onchange={(ev) => (ev.currentTarget.value === "mixed" ? reset("repeat") : set("repeat", ev.currentTarget.value || null))}>
            {#if now.repeat.mixed}<option value="mixed">{tr("view.batchMixed")}</option>{/if}
            {#each repeatOptions(now.repeat.value as string | null) as o (o)}<option value={o}>{o ? humanRepeat(o) : tr("common.noRepeat")}</option>{/each}
          </select>
        </BatchField>
      </div>
      {#if open.length && quickDates.length}
        <PillGroup tip={withShortcut} class="qx-detail-row qx-detail-quick" pills={quickDates.map((q) => ({ label: q.label, cls: "qx-btn qx-btn-xs" }))} selected={pickedDate} onSelect={(i) => pickDate(quickDates[i].date)} />
      {/if}
    </div>

    <div class="qx-detail-sec qx-prop-group qx-prop-time">
      <div class="qx-detail-date-head"><span class="qx-detail-label">{tr("view.timeRow")}</span></div>
      <div class="qx-detail-row qx-detail-pair">
        {@render durationField("estimate", tr("view.estimate"), "2h")}
        {@render durationField("spent", tr("view.spent"), "0m")}
      </div>
    </div>

    <BatchField label={tr("common.priority")} mixed={now.priority.mixed} changed={draft.has("priority")} covers={false} onReset={() => reset("priority")}>
      <PillGroup tip={withShortcut} class="qx-detail-pri-pills" pills={FLAGS} selected={draft.has("priority") || !now.priority.mixed ? (shown("priority") as number) : -1} onSelect={(i) => set("priority", i)} />
    </BatchField>

    <BatchTags bind:this={tagField} label={tr("common.tags")} {app} {store} {hits} changes={tags} attach={adds} />
    <BatchSet label={tr("goals.goals")} entries={goalEntries} total={hits.length} changes={goals}>
      <input class="qx-tag-input qx-goal-input" data-field="goals" type="text" placeholder={tr("goals.addGoal")} {@attach goalInput} />
    </BatchSet>
    {#if open.length}
      <BatchSet label={tr("view.blockedBy")} entries={blockerEntries} total={open.length} changes={blockers}>
        <input class="qx-tag-input qx-blocker-input" data-field="blockers" type="text" placeholder={tr("view.addBlocker")} {@attach blockerInput} />
      </BatchSet>
      <BatchSet label={tr("view.waitingFor")} entries={personPills} total={open.length} changes={people}>
        <input class="qx-tag-input qx-person-input" data-field="people" type="text" placeholder={tr("view.addPerson")} {@attach personInput} />
      </BatchSet>
      {#if personPills.length}
        <div class="qx-detail-row qx-detail-pair">{@render dateField("since", tr("view.since"), "date")}</div>
      {/if}
    {/if}
  </div>

  <div class="qx-detail-btns">
    <button class="qx-btn-primary" disabled={!changed} {@attach tooltip(tips.apply, { placement: "top" })} onclick={apply}>{tr("modal.apply")}</button>
    <button class="qx-btn" {@attach tooltip(tips.cancel, { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  </div>
</div>

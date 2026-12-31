<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // Detail drawer rows for blockers and waiting: "Blocked by" (chips and the blocker input), "Blocks", and
  // "Waiting for" (people, the person input, the since date, "Follow up" and "Answer received")
  import { Menu } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
  import { BlockerSuggest, PersonSuggest } from "#obsidian-plugin/view/suggest/blocker";
  import { addFollowUpDays, addPerson } from "./row";
  import { peopleOf } from "./waiting";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";
  import RemovablePill from "@quiet-tasks/ui-controls/RemovablePill.svelte";
  import { hostSupports } from "#obsidian-plugin/hostFeatures";

  // @tg: implements:: [[openspec:task-dependencies#Blockers in the detail drawer]] {reviewed: "fp:8ddb9c8708a5"}
  // @tg: implements:: [[openspec:waiting-for#Waiting in the detail drawer]] {reviewed: "fp:8ddb9c8708a5"}
  let { ctx, list, task }: { ctx: TaskHost; list: ListInfo; task: TaskNode } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    return {
      open: isOpenStatus(task.status),
      blockers: ctx.store.deps.blockers(task).map((b) => ({ ...b })),
      blocks: ctx.store.deps.blocks(task).map((d) => ({ id: d.task.id, title: d.task.title, done: !isOpenStatus(d.task.status) })),
      people: peopleOf(ctx, task, list),
      since: task.since,
    };
  });

  /** Whether a blocker can be opened: a task in another note only where the host can show notes */
  const canOpenBlocker = (b: (typeof info.blockers)[number]) => b.target?.kind !== "note" || hostSupports("openNotes");

  /** Open a blocker: a task in a list in the drawer, a task in another note in its file at its line */
  function openBlocker(b: (typeof info.blockers)[number]) {
    if (b.target?.kind === "task") ctx.selectTask(b.target.task.id);
    else if (b.target?.kind === "note") void ctx.openNoteAt(b.target.path, b.target.line);
  }

  const blockerInput = suggester((el) => new BlockerSuggest(ctx.app, el, ctx.store, { candidates: () => ctx.store.blockerCandidates(task.id), onPick: (id) => void ctx.store.addBlocker(task.id, id) }));

  let personSuggest: PersonSuggest | null = null;
  const personInput = suggester(
    (el) => new PersonSuggest(ctx.app, el, ctx.store, {
      sourcePath: () => list.path,
      current: () => task.waiting || [],
      onPick: (entry) => void addPerson(ctx, task.id, entry),
    }),
    (s) => (personSuggest = s)
  );

  // Enter in these inputs belongs to them, not to the drawer's "Enter saves and closes"
  function stopEnter(ev: KeyboardEvent) {
    if (ev.key === "Enter" && !isImeEvent(ev) && !ev.ctrlKey && !ev.metaKey) ev.stopPropagation();
    if (ev.key === "Escape" && personSuggest?.consumes(ev)) ev.stopPropagation();
  }

  /** The days of "Follow up" below its button, also when it was pressed with the keyboard */
  // @tg: implements:: [[openspec:waiting-for#Waiting in the detail drawer]]
  function openFollowUp(ev: MouseEvent) {
    const menu = new Menu();
    addFollowUpDays(ctx, menu, task.id);
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    menu.showAtPosition({ x: r.left, y: r.bottom + 4 });
  }

  function onSince(ev: Event) {
    const v = (ev.currentTarget as HTMLInputElement).value || null;
    void ctx.store.setWaitingSince(task.id, v);
  }
</script>

{#if info.open || info.blockers.length}
  <div class="qx-detail-label">{tr("view.blockedBy")}</div>
  <div class="qx-detail-deps qx-field-tag-box qx-deps-blockers">
    {#each info.blockers as b (b.link)}
      <RemovablePill
        class={["qx-dep-chip", { "is-done": !!b.target && !b.open, "is-unknown": !b.target, "is-plain": !canOpenBlocker(b) }]}
        data-link={b.link}
        label={b.label}
        labelClass="qx-dep-chip-label"
        onOpen={canOpenBlocker(b) ? () => openBlocker(b) : undefined}
        removeClass="qx-tag-rm qx-dep-rm"
        onRemove={info.open ? () => void ctx.store.removeBlocker(task.id, b.link) : undefined}
      >
        {#if !b.target}<span class="qx-dep-chip-note">{tr("view.notFound")}</span>{:else if b.circular}<span class="qx-dep-chip-note">{tr("view.circular")}</span>{/if}
      </RemovablePill>
    {/each}
    {#if info.open}
      <input class="qx-tag-input qx-blocker-input" type="text" placeholder={tr("view.addBlocker")} data-focus-key="blocker-input" onkeydown={stopEnter} {@attach blockerInput} />
    {/if}
  </div>
{/if}
{#if info.blocks.length}
  <div class="qx-detail-label">{tr("view.blocks")}</div>
  <div class="qx-detail-deps qx-field-tag-box qx-deps-blocks">
    {#each info.blocks as d (d.id)}
      <RemovablePill class={["qx-dep-chip", { "is-done": d.done }]} label={d.title} labelClass="qx-dep-chip-label" onOpen={() => ctx.selectTask(d.id)} />
    {/each}
  </div>
{/if}
{#if info.open || info.people.length}
  <div class="qx-detail-label">{tr("view.waitingFor")}</div>
  <div class="qx-detail-deps qx-field-tag-box qx-deps-people">
    {#each info.people as p (p.key)}
      <RemovablePill
        class={["qx-dep-chip qx-person-chip", { "has-note": !!p.path && hostSupports("openNotes") }]}
        label={p.display}
        labelClass="qx-dep-chip-label"
        onOpen={hostSupports("openNotes") ? () => p.path && ctx.openFile(p.path) : undefined}
        removeClass="qx-tag-rm qx-dep-rm"
        onRemove={info.open ? () => void ctx.store.removeWaiting(task.id, p.entry) : undefined}
      />
    {/each}
    {#if info.open}
      <input class="qx-tag-input qx-person-input" type="text" placeholder={tr("view.addPerson")} data-focus-key="person-input" onkeydown={stopEnter} {@attach personInput} />
    {/if}
  </div>
  {#if info.open && info.people.length}
    <div class="qx-detail-row qx-waiting-since">
      <span class="qx-add-field-cap">{tr("view.since")}</span>
      <input class="qx-field-date qx-since-input" type="date" value={info.since || ""} data-focus-key="since" onchange={onSince} />
      <span class="qx-waiting-btns">
        <button class="qx-btn qx-btn-xs qx-follow-up-btn" aria-haspopup="menu" data-focus-key="follow-up" onclick={openFollowUp}>{tr("view.followUp")}</button>
        <button class="qx-btn qx-btn-xs qx-answer-btn" data-focus-key="answer" onclick={() => void ctx.store.answerReceived(task.id)}>{tr("view.answerReceived")}</button>
      </span>
    </div>
  {/if}
{/if}

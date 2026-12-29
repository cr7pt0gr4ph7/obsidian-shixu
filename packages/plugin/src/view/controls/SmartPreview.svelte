<script lang="ts">
  // Live preview of what quick-add parsing recognizes in a task title (date, time, repeat, priority, tags, estimate,
  // people, blockers, links);
  // hidden until the text contains something recognizable. A click on a chip switches it off, so its words stay in the title, or on again
  import { tr } from "@quiet-tasks/i18n";
  import { humanDate, humanRepeat } from "@quiet-tasks/task-views/dateLabels";
  import { SvelteSet } from "svelte/reactivity";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { blockerPart, linkPart, tagPart, type QuickAddPart } from "@quiet-tasks/task-parser/quickAdd/parts";
  import { parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
  import { parseTitleEdit } from "@quiet-tasks/task-parser/quickAdd/titleEdit";
  import { formatDuration } from "@quiet-tasks/utilities/duration";
  import { describeLink } from "@quiet-tasks/task-parser/text/links";
  import { parseLink } from "@quiet-tasks/task-store/blockers/dependencies";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { EMOJI_BLOCKED_BY, EMOJI_DEADLINE, EMOJI_LINK, getDayEmoji } from "@quiet-tasks/task-parser/format/options";

  // @tg: implements:: [[openspec:quick-add-parsing#Live preview]]
  // @tg: implements:: [[openspec:quick-add-parsing#Deadlines]]
  // @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
  // @tg: implements:: [[openspec:quick-add-parsing#Blockers by title]]
  // @tg: implements:: [[openspec:quick-add-parsing#Editing a title]]
  // @tg: implements:: [[openspec:quick-add-parsing#Switching chips off]]
  let {
    text,
    store,
    list,
    edited,
    off = new SvelteSet(),
  }: {
    text: string;
    store: TaskStore;
    /** The list the task will go to */
    list: string | null;
    /** The task whose title is edited, with the title the field started with */
    edited?: { id: string; from: string };
    /** The parts switched off; kept by the field, which forgets them once its text is used or discarded */
    off?: SvelteSet<QuickAddPart>;
  } = $props();

  /** The title of the task a blocker names, or the link with "Not found" */
  function blockerText(link: string): string {
    const { block, alias, text: target } = parseLink(link);
    if (block) return alias ?? target;
    return store.blockerByTitle(link, list, edited?.id, edited && store.find(edited.id)?.task)?.task.title ?? `${target} (${tr("view.notFound")})`;
  }

  const chips = $derived.by(() => {
    const v = text.trim();
    if (!v || v === edited?.from) return [];
    const p = edited ? parseTitleEdit(edited.from, v) : parseSmartInput(v);
    const out: { part: QuickAddPart; text: string; cls: string }[] = [];
    if (p.due) out.push({ part: "due", text: `${getDayEmoji()} ${humanDate(p.due)}`, cls: "qx-chip-date" });
    if (p.deadline) out.push({ part: "deadline", text: `${EMOJI_DEADLINE} ${humanDate(p.deadline)}`, cls: "qx-chip-deadline" });
    if (p.time) out.push({ part: "time", text: `⏰ ${p.time}`, cls: "qx-chip-time" });
    if (p.repeat) out.push({ part: "repeat", text: `🔁 ${humanRepeat(p.repeat)}`, cls: "qx-chip-repeat" });
    if (p.important && p.urgent) out.push({ part: "priority", text: tr("common.importantUrgent"), cls: "qx-chip-q1" });
    else if (p.important) out.push({ part: "priority", text: tr("common.important"), cls: "qx-chip-q2" });
    else if (p.urgent) out.push({ part: "priority", text: tr("common.urgent"), cls: "qx-chip-q3" });
    for (const tag of p.tags) out.push({ part: tagPart(tag), text: `#${tag}`, cls: "qx-chip-tag" });
    if (p.estimate) out.push({ part: "estimate", text: tr("view.previewEstimate", { time: formatDuration(p.estimate) }), cls: "qx-chip-estimate" });
    if (p.waiting.length) out.push({ part: "waiting", text: tr("view.previewWaiting", { names: p.waiting.map((w) => (w.startsWith("[[") ? describeLink(w).label : w)).join(tr("common.listSeparator")) }), cls: "qx-chip-waiting" });
    for (const b of p.blockedBy) out.push({ part: blockerPart(b), text: `${EMOJI_BLOCKED_BY} ${blockerText(b)}`, cls: "qx-chip-blocker" });
    for (const l of p.links) out.push({ part: linkPart(l.target), text: `${EMOJI_LINK} ${describeLink(l.target).label}`, cls: "qx-chip-link" });
    // `#Home #home`: two tags for the parser, one for the task
    return out.filter((c, i) => out.findIndex((x) => x.part === c.part) === i);
  });

  /** The chip just switched off: it keeps its "x" until the pointer comes back to it */
  let fresh: QuickAddPart | null = $state(null);

  function toggle(ev: MouseEvent, part: QuickAddPart) {
    ev.stopPropagation();
    fresh = null;
    if (off.delete(part)) return;
    off.add(part);
    fresh = part;
  }
</script>

<div class="qx-smart-preview" class:qx-hidden={!chips.length}>
  {#each chips as c (c.part)}{@const on = !off.has(c.part)}<button
      type="button"
      class="qx-smart-chip {c.cls}"
      class:is-off={!on}
      class:is-fresh={fresh === c.part}
      tabindex="-1"
      aria-pressed={on}
      {@attach tooltip(tr(on ? "view.chipOff" : "view.chipOn"))}
      onmousedown={(ev) => ev.preventDefault()}
      onclick={(ev) => toggle(ev, c.part)}
      onpointerleave={() => (fresh = null)}
      ><span class="qx-smart-chip-text">{c.text}</span><span class="qx-smart-chip-ic is-x" {@attach icon("x")}></span>{#if !on}<span
          class="qx-smart-chip-ic is-check"
          {@attach icon("check")}
        ></span>{/if}</button
    >{/each}
</div>

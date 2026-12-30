// Drag and drop on sidebar entries besides "My lists" (RailListItem): tasks dropped on a tag, a context or "My day", and the
// order of "My favorites"
import { hasTag, tagKey } from "@quiet-tasks/task-parser/text/tags";
import type { Attachment } from "svelte/attachments";
import { today } from "@quiet-tasks/utilities/dates";
import { tr } from "@quiet-tasks/i18n";
import { findContext } from "@quiet-tasks/task-store/contexts";
import { hasContextTag } from "@quiet-tasks/task-views/contexts";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
import { dropOnDay, dropTasks } from "#obsidian-plugin/view/task/cardDrops";
import { batchSelection } from "#obsidian-plugin/view/task/batchSelect";
import { listeners, TASK } from "#obsidian-plugin/view/task/dragBase";

/** Drag data: the name of a dragged context */
export const CONTEXT = "text/qx-context";
/** Drag data: the name of a dragged entry of "My favorites" */
export const FAVORITE = { list: "text/qx-fav-list", tag: "text/qx-fav-tag" } as const;

/** A sidebar entry that takes dropped tasks: tinted as a list is while a task is dragged over it. The marks of the board's targets are not its own, so it removes its mark itself. While `refuses` returns true it takes no tasks and shows no mark */
function railDropZone(ctx: QxViewContext, drop: (taskId: string, group: string[] | null) => void, refuses?: () => boolean): Attachment<HTMLElement> {
  return listeners((el, on) => {
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(TASK) || refuses?.()) return;
      ev.preventDefault();
      el.classList.add("is-drag-over");
    });
    on("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node | null)) el.classList.remove("is-drag-over");
    });
    on("drop", (ev) => {
      el.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData(TASK);
      if (!taskId || refuses?.()) return;
      ev.preventDefault();
      drop(taskId, ctx.draggingGroup);
    });
  });
}

/** A tag: the dropped tasks get it, unless they have exactly this tag (in any case), and stay where they are (see `addTag`) */
// @tg: implements:: [[openspec:sidebar#Dropping tasks on tags and My day]]
export function tagDrop(ctx: QxViewContext, tag: string): Attachment<HTMLElement> {
  return railDropZone(ctx, (id, group) => addTag(ctx, id, group, tag, (t) => hasTag(t.tags, tag)));
}

/**
 * A context: the dropped tasks get its first tag, unless they have one of its tags themselves, and stay where they are
 * (see `addTag`). A context without tags takes nothing
 */
// @tg: implements:: [[openspec:contexts#Dropping tasks on a context]]
export function contextDrop(ctx: QxViewContext, name: string): Attachment<HTMLElement> {
  const context = () => findContext(ctx.store.getSettings().contexts, name);
  return railDropZone(
    ctx,
    (id, group) => {
      const c = context();
      if (c) addTag(ctx, id, group, c.tags[0].tag, (t) => hasContextTag(t, c));
    },
    () => !context()?.tags.length
  );
}

/**
 * Add `tag` to the dropped tasks for which `has` is false. Of a batch selection every selected task counts, also a
 * subtask selected together with its task; subtasks that only come along with their task get no tag
 */
function addTag(ctx: QxViewContext, taskId: string, group: string[] | null, tag: string, has: (t: { tags: string[] }) => boolean) {
  const text = (n: number) => tr("view.taggedTasks", { count: n, tag });
  const change = (t: { tags: string[] }) => {
    if (!has(t)) t.tags = [...t.tags, tag];
  };
  // The dragged group leaves out subtasks of selected tasks, so take the selection itself
  const selected = group && batchSelection(ctx);
  void dropTasks(ctx, taskId, selected, (ids) => ctx.store.applyDrop(ids, "edit", change, { nested: true }), { one: () => text(1), many: text, keepsSubtasks: true });
}

/** "My day": the dropped tasks move to today */
// @tg: implements:: [[openspec:sidebar#Dropping tasks on tags and My day]]
export function myDayDrop(ctx: QxViewContext): Attachment<HTMLElement> {
  return railDropZone(ctx, (id, group) => void dropOnDay(ctx, id, group, today()));
}

/** The favorite being dragged */
let dragged: { kind: "list" | "tag"; name: string } | null = null;

/**
 * An entry of "My favorites": dragged onto another one of its kind it takes that one's place, shown by a line above it
 * (moved up) or below it (moved down). Lists stay above tags, so a tag has no place among the lists. The drag has its own
 * data type: neither "My lists" nor the board takes it
 */
// @tg: implements:: [[openspec:sidebar#Reordering favorites]]
export function favoriteDrag(ctx: QxViewContext, kind: "list" | "tag", name: string): Attachment<HTMLElement> | undefined {
  if (isCoarsePointer()) return undefined;
  const type = FAVORITE[kind];
  return listeners((el, on) => {
    const unmark = () => el.classList.remove("is-drop-before", "is-drop-after");
    el.draggable = true;
    on("dragstart", (ev) => {
      ev.dataTransfer?.setData(type, name);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      dragged = { kind, name };
      el.classList.add("is-dragging");
    });
    on("dragend", () => {
      dragged = null;
      el.classList.remove("is-dragging");
      unmark();
    });
    on("dragover", (ev) => {
      if (!ev.dataTransfer?.types.includes(type) || dragged?.kind !== kind || dragged.name === name) return;
      ev.preventDefault();
      const st = ctx.store.getSettings();
      const names = kind === "list" ? st.pinnedLists || [] : (st.pinnedTags || []).map(tagKey);
      const at = (n: string) => names.indexOf(kind === "list" ? n : tagKey(n));
      const down = at(dragged.name) < at(name);
      el.classList.toggle("is-drop-before", !down);
      el.classList.toggle("is-drop-after", down);
    });
    on("dragleave", (ev) => {
      if (!el.contains(ev.relatedTarget as Node | null)) unmark();
    });
    on("drop", (ev) => {
      unmark();
      const from = ev.dataTransfer?.getData(type);
      if (!from || from === name) return;
      ev.preventDefault();
      void ctx.store.reorderFavorite(kind, from, name);
    });
    return () => {
      el.draggable = false;
    };
  });
}

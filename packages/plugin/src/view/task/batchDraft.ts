// The batch details keep what was entered when they close without "Apply": a notice offers to go back to it
import { Notice } from "obsidian";
import { SvelteSet } from "svelte/reactivity";
import { tr } from "@quiet-tasks/i18n";
import type { NamedPerson } from "@quiet-tasks/task-store/batchEdit";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { Section } from "#obsidian-plugin/view/sections";
import type { SetChange } from "#obsidian-plugin/view/task/BatchSet.svelte";
import { closeWhatNow } from "#obsidian-plugin/view/whatnow/screen";

/** The fields of the batch details with one value */
export type BatchFieldName = "list" | "startDate" | "due" | "deadline" | "time" | "repeat" | "estimate" | "spent" | "priority" | "since";

/** What was entered in the batch details and not applied */
export interface BatchDraft {
  fields: [BatchFieldName, string | number | null][];
  quickDate: boolean;
  startCleared: boolean;
  tags: [string, SetChange][];
  goals: [string, SetChange][];
  blockers: [string, SetChange][];
  people: [string, SetChange][];
  chosen: [string, NamedPerson][];
  /** Text typed into the inputs that add entries, by their `data-field` */
  typed: [string, string][];
}

/** Open batch details: the tasks they edit, where they were opened, and what they start with */
export interface BatchDetails {
  ids: string[];
  /** The `batchViewKey()` they were opened in; they close with that view (see `QxApp.svelte`) */
  view: string;
  section: Section;
  listName: string | null;
  draft?: BatchDraft;
}

/** How long the notice is shown (ms): as long as the other notice that can be clicked */
export const DISCARD_NOTICE_MS = 8000;

/** Say that the changes of closed batch details are gone; a click on the notice brings the details back with them */
// @tg: implements:: [[openspec:task-detail#Returning to discarded batch changes]]
export function showDiscardNotice(ctx: QxViewContext, details: BatchDetails) {
  ctx.discardNotice?.hide();
  const msg = document.createElement("span");
  msg.className = "qx-batch-discard-notice";
  const link = document.createElement("a");
  link.href = "#";
  link.textContent = tr("view.batchReturn");
  msg.append(tr("view.batchDiscarded"), " ", link);
  const frag = document.createDocumentFragment();
  frag.append(msg);
  const notice = new Notice(frag, DISCARD_NOTICE_MS);
  ctx.discardNotice = notice;
  // The whole notice, with the space around its text, can be clicked; Enter on the link clicks it too
  const box = msg.closest<HTMLElement>(".notice") ?? msg;
  box.addEventListener("click", (ev) => {
    ev.preventDefault();
    notice.hide();
    void reopenBatchDetails(ctx, details);
  });
}

/**
 * Open batch details again as they were: in their view, with an open drawer closed as its close button would, and in batch
 * mode, with their tasks selected if it had ended
 */
// @tg: implements:: [[openspec:task-detail#Returning to discarded batch changes]]
async function reopenBatchDetails(ctx: QxViewContext, details: BatchDetails) {
  await ctx.reveal();
  if (ctx.whatNow) closeWhatNow(ctx);
  if (ctx.selectedId) {
    await ctx.flushPendingEdits();
    ctx.hideDetail();
  }
  if (details.section === "single-list" && details.listName !== null) {
    if (ctx.section !== "single-list" || ctx.activeListName !== details.listName) ctx.showList(details.listName);
  } else if (ctx.section !== details.section) ctx.setSection(details.section);
  if (!ctx.batchMode) {
    ctx.batchMode = true;
    ctx.batchSelections.set(ctx.batchViewKey(), new SvelteSet(details.ids.filter((id) => ctx.store.find(id))));
  }
  ctx.batchDetail = { ...details, view: ctx.batchViewKey() };
  ctx.render();
}

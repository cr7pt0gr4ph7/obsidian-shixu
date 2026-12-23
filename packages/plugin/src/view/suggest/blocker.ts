import { App, TFile } from "obsidian";
import { StableInputSuggest } from "./placement";
import { wordsOf } from "./match";
import type { TaskStore } from "../../store";
import { listColorClass, listColorVar } from "../../lists/appearance";
import type { ListInfo, TaskNode } from "../../tasks/model";
import { isInFolder } from "../../lists/folders";
import { personOf } from "../../features/blockers/dependencies";
import { isImeEvent } from "../ime";
import { tr } from "../../i18n";

/** At most this many suggestions are shown */
const MAX_SUGGESTIONS = 50;

/** Whether every typed word is found in `text` (ignoring case) */
export function containsWords(text: string, query: string): boolean {
  const hay = text.toLowerCase();
  return wordsOf(query).every((w) => hay.includes(w));
}

/** Common behavior of the blocker, person and link inputs: Enter and Escape belong to the open list, `consumes` tells */
export abstract class PickerSuggest<T> extends StableInputSuggest<T> {
  protected isOpen = false;
  protected lastSelectEvent: Event | null = null;

  constructor(
    app: App,
    protected inputEl: HTMLInputElement
  ) {
    super(app, inputEl);
    this.limit = MAX_SUGGESTIONS + 1;
  }

  /** Whether this key press is handled by the suggestion list (it is open, or this key press just picked a suggestion) */
  consumes(ev: KeyboardEvent): boolean {
    return this.isOpen || ev.defaultPrevented || this.lastSelectEvent === ev;
  }

  open() {
    super.open();
    this.isOpen = true;
  }

  close() {
    super.close();
    this.isOpen = false;
  }
}

/**
 * Suggestion input for a blocker of a task, or of several tasks: the open top-level tasks they can be blocked by (see
 * `TaskStore.blockerCandidates`), the tasks of their own list first, narrowed by the typed words
 */
// @tg: implements:: [[openspec:task-dependencies#Choosing blockers]]
export class BlockerSuggest extends PickerSuggest<{ list: ListInfo; task: TaskNode }> {
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { candidates: () => { list: ListInfo; task: TaskNode }[]; onPick: (blockerId: string) => void }
  ) {
    super(app, inputEl);
  }

  protected getSuggestions(query: string): { list: ListInfo; task: TaskNode }[] {
    const q = query.trim();
    return this.opts
      .candidates()
      .filter((c) => !q || containsWords(c.task.title, q))
      .slice(0, MAX_SUGGESTIONS);
  }

  renderSuggestion(c: { list: ListInfo; task: TaskNode }, el: HTMLElement) {
    el.addClass("qx-task-suggestion");
    el.createSpan({ cls: "qx-task-suggestion-title", text: c.task.title });
    const color = this.store.colorOf(c.list.name);
    const listEl = el.createSpan({ cls: `qx-task-suggestion-list ${listColorClass(color)}`, text: c.list.name });
    const cssColor = listColorVar(color);
    if (cssColor) listEl.style.setProperty("--qx-c", cssColor);
  }

  selectSuggestion(c: { list: ListInfo; task: TaskNode }, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    this.close();
    this.inputEl.value = "";
    this.opts.onPick(c.task.id);
  }
}

/** A suggestion of the person input: someone other tasks wait for, a note of the vault, or the typed text as a name */
export type PersonChoice = { kind: "person" | "note" | "name"; entry: string; label: string; hint?: string };

/**
 * Suggestion input for a person a task waits for: first the people other tasks wait for, then the notes of the vault
 * (outside the task folder), narrowed by the typed words, then the typed text as a plain name. People the task already
 * waits for are left out.
 */
// @tg: implements:: [[openspec:waiting-for#Marking a task as waiting]]
export class PersonSuggest extends PickerSuggest<PersonChoice> {
  constructor(
    app: App,
    inputEl: HTMLInputElement,
    private store: TaskStore,
    private opts: { sourcePath: () => string; current: () => string[]; onPick: (entry: string) => void }
  ) {
    super(app, inputEl);
    inputEl.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev) || this.consumes(ev) || ev.key !== "Enter") return;
      ev.preventDefault();
      this.commitText();
    });
  }

  /** Add the typed text as a plain name (Enter while no suggestion list is open) */
  commitText() {
    const v = this.inputEl.value.trim();
    if (!v) return;
    this.inputEl.value = "";
    this.opts.onPick(v);
  }

  protected getSuggestions(query: string): PersonChoice[] {
    const q = query.trim();
    const source = this.opts.sourcePath();
    const taken = new Set(this.opts.current().map((e) => personOf(this.store, e, source).key));
    const out: PersonChoice[] = [];
    const known = new Map<string, PersonChoice>();
    for (const l of this.store.lists) {
      const walk = (ts: TaskNode[]) => {
        for (const t of ts) {
          for (const entry of t.waiting || []) {
            const p = personOf(this.store, entry, l.path);
            if (taken.has(p.key) || known.has(p.key)) continue;
            // Written for the file of this task: a link names the person's note by its shortest link text
            const own = p.path ? `[[${this.store.deps.linkText(p.path, source)}]]` : p.name;
            known.set(p.key, { kind: "person", entry: own, label: p.name });
          }
          walk(t.children);
        }
      };
      walk(l.tasks);
    }
    for (const c of known.values()) if (!q || containsWords(c.label, q)) out.push(c);
    const notes = this.app.vault
      .getMarkdownFiles()
      .filter((f: TFile) => !isInFolder(f.path, this.store.folder) && !taken.has(f.basename.toLowerCase()) && !known.has(f.basename.toLowerCase()))
      .filter((f: TFile) => !q || containsWords(f.basename, q))
      .sort((a: TFile, b: TFile) => a.basename.localeCompare(b.basename));
    for (const f of notes) {
      if (out.length >= MAX_SUGGESTIONS) break;
      out.push({ kind: "note", entry: `[[${this.store.deps.linkText(f.path, source)}]]`, label: f.basename, hint: f.parent && f.parent.path !== "/" ? f.parent.path : undefined });
    }
    if (q && !taken.has(q.toLowerCase()) && !out.some((c) => c.label.toLowerCase() === q.toLowerCase())) out.push({ kind: "name", entry: q, label: q });
    return out;
  }

  renderSuggestion(c: PersonChoice, el: HTMLElement) {
    el.addClass("qx-person-suggestion");
    el.createSpan({ cls: "qx-person-suggestion-name", text: c.label });
    if (c.kind === "name") el.createSpan({ cls: "qx-person-suggestion-hint", text: tr("view.plainName") });
    else if (c.hint) el.createSpan({ cls: "qx-person-suggestion-hint", text: c.hint });
  }

  selectSuggestion(c: PersonChoice, evt: MouseEvent | KeyboardEvent) {
    this.lastSelectEvent = evt;
    this.close();
    this.inputEl.value = "";
    this.opts.onPick(c.entry);
  }
}

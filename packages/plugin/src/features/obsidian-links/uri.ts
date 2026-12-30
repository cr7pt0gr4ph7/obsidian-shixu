// `obsidian://quiet-tasks?…` links: opening a section, a list, a task or a tag filter, and adding a task from quick-add text,
// for phone shortcuts, launchers and bookmarklets. The parameters mirror the plugin API's `open()` and `addTask()`.
// Any app or web page can open such a link, so a link only adds a task without the "New task" dialog when the user
// turned that on, and the first adding link asks.
import { sameTag } from "@quiet-tasks/task-parser/text/tags";
import { Notice, type App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { linkFromText } from "@quiet-tasks/task-parser/text/links";
import { ensureIncomingList, outsideList, rememberOutsideList, resolveTaskRef } from "#obsidian-plugin/entry";
import type { QxSettings } from "#obsidian-plugin/settings/index";
import type { TaskStore } from "#obsidian-plugin/store";
import { AddTaskModal } from "#obsidian-plugin/view/modals/addTask";
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";
import { SECTION_NAMES, type Section, type SectionName } from "#obsidian-plugin/view/sections";

/** What the link handler needs from the plugin */
export interface LinkHost {
  app: App;
  store: TaskStore;
  settings: QxSettings;
  saveSettings(): Promise<void>;
  ensureTasksLoaded(): Promise<void>;
  /** Open the view and show a section, a list or a task, with a tag filter */
  showInView(target: { section?: Section; list?: string; taskId?: string; tag?: string }): Promise<void>;
}

/** The longest `add` text a link may give; the rest is cut off */
export const MAX_LINK_TEXT = 500;

/**
 * The `add` text of a link as a one-line title: line breaks and tabs become spaces, runs of spaces one, a block id at
 * its end is removed and it is cut to `MAX_LINK_TEXT` characters
 */
// @tg: implements:: [[openspec:obsidian-links#Text from links]]
export function cleanLinkText(text: string): string {
  const one = text.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  return one.replace(/(?:^|\s)\^[A-Za-z0-9-]+$/, "").trim().slice(0, MAX_LINK_TEXT).trim();
}

/** The `note` of a link as note lines: its lines, trimmed, without empty ones */
// @tg: implements:: [[openspec:obsidian-links#Text from links]]
export function cleanLinkNote(note: string | undefined): string[] {
  return (note ?? "")
    .split(/\r\n?|\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** The `link` of a link as a task link: a web address (`http://`, `https://`) or a wikilink, else null */
// @tg: implements:: [[openspec:obsidian-links#Text from links]]
export function cleanLinkTarget(link: string | undefined): string | null {
  const v = (link ?? "").trim();
  if (/^https?:\/\/\S+$/i.test(v)) return linkFromText(v);
  if (/^\[\[[^[\]\n]+\]\]$/.test(v)) return v;
  return null;
}

/** Handle an `obsidian://quiet-tasks` link with its (URL-decoded) parameters */
// @tg: implements:: [[openspec:obsidian-links#Link action]]
export async function handleQxLink(host: LinkHost, params: Record<string, string | undefined>) {
  await host.ensureTasksLoaded();
  if (params.add !== undefined) return addFromLink(host, params);
  return openFromLink(host, params);
}

/** Without `add`: open the view on a section, a list or a task, with a tag filter; a target that doesn't exist only shows a notice */
// @tg: implements:: [[openspec:obsidian-links#Opening from a link]]
async function openFromLink(host: LinkHost, params: Record<string, string | undefined>) {
  const { store } = host;
  const cant = (reason: string) => void new Notice(tr("links.uri.cantOpen", { reason }));
  const target: { section?: Section; list?: string; taskId?: string; tag?: string } = {};
  if (params.section !== undefined) {
    if (!(SECTION_NAMES as readonly string[]).includes(params.section)) return cant(tr("links.uri.unknownSection", { name: params.section }));
    target.section = params.section as SectionName;
  }
  if (params.list !== undefined) {
    const list = store.list(params.list);
    if (!list) return cant(tr("links.uri.unknownList", { name: params.list }));
    target.list = list.name;
  }
  if (params.task !== undefined) {
    const r = resolveTaskRef(store, params.task);
    if (!r?.hit) return cant(tr("links.uri.unknownTask", { name: params.task }));
    target.list = r.hit.list.name;
    target.taskId = r.hit.task.id;
  }
  if (params.tag !== undefined) {
    const tag = params.tag.replace(/^#+/, "").trim();
    const known = store.allTags().find((t) => sameTag(t.tag, tag));
    if (!known) return cant(tr("links.uri.unknownTag", { name: params.tag }));
    target.tag = known.tag;
  }
  await host.showInView(target);
}

/** With `add`: the prefilled dialog, or the task added right away when the user chose so; the first such link asks */
// @tg: implements:: [[openspec:obsidian-links#Adding from a link]]
// @tg: implements:: [[openspec:obsidian-links#First link that adds a task]]
async function addFromLink(host: LinkHost, params: Record<string, string | undefined>) {
  const text = cleanLinkText(params.add ?? "");
  if (host.settings.dialogs?.addingFromLinks === undefined) {
    new ConfirmModal(host.app, {
      title: tr("links.uri.askTitle"),
      message: tr("links.uri.askMessage", { text }),
      cancelText: tr("links.uri.alwaysAsk"),
      confirmText: tr("links.uri.addWithoutAsking"),
      onCancel: async () => {
        await answer(host, "ask");
        add(host, params, text);
      },
      onConfirm: async () => {
        await answer(host, "add");
        add(host, params, text);
      },
    }).open();
    return;
  }
  add(host, params, text);
}

/** Record the answer to "Add tasks from links without asking?" and the setting it chooses */
async function answer(host: LinkHost, choice: "ask" | "add") {
  host.settings.dialogs = { ...(host.settings.dialogs ?? {}), addingFromLinks: choice };
  host.settings.addFromLinksWithoutAsking = choice === "add";
  await host.saveSettings();
}

/** Add the task of a link at once while "Add tasks from links without asking" is on, else open the prefilled dialog */
// @tg: implements:: [[openspec:obsidian-links#Adding without asking]]
function add(host: LinkHost, params: Record<string, string | undefined>, text: string) {
  const { store } = host;
  const note = cleanLinkNote(params.note);
  const link = cleanLinkTarget(params.link);
  const target = outsideList(store, params.list);
  if (host.settings.addFromLinksWithoutAsking === true && target.name !== null && text) {
    void (async () => {
      const list = target.incoming ? await ensureIncomingList(store) : target.name;
      if (!list) return;
      const id = await store.addTask(list, text, undefined, { note: note.length ? note : undefined, links: link ? [{ type: "link", target: link }] : undefined });
      if (!id) return;
      rememberOutsideList(store, list);
      new Notice(tr("modal.addedTo", { listName: list }));
    })();
    return;
  }
  if (target.name === null) new Notice(tr("links.uri.noList", { name: params.list }));
  new AddTaskModal(host.app, store, {
    defaultList: target.name ?? store.incomingList,
    createDefaultList: true,
    onDone: (l) => rememberOutsideList(store, l),
    title: text,
    note,
    links: link ? [{ type: "link", target: link }] : undefined,
  }).open();
}

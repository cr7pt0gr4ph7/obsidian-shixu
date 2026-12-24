// A view context over an in-memory task store, for component tests
import { TFile } from "obsidian";
import { DEFAULT_SETTINGS, type QxSettings } from "#obsidian-plugin/settings/index";
import { TaskStore } from "#obsidian-plugin/store";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import type { ListInfo } from "@quiet-tasks/task-parser/model";
import { SubPluginHost } from "#obsidian-plugin/extensions/host";
import { setActiveExtensions } from "#obsidian-plugin/extensions/index";
import { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { CORE } from "#obsidian-plugin/view/coreExtensions";

/** Lists given as Markdown task lines, keyed by list name */
export function makeContext(lists: Record<string, string>, settings: Partial<QxSettings> = {}) {
  const s: QxSettings = { ...DEFAULT_SETTINGS, ...settings };
  const written = new Map<string, string>();
  const app = {
    vault: {
      // Files the store has written exist from then on, so its next saves find them
      getAbstractFileByPath: (p: string) => (written.has(p) ? Object.assign(new TFile(), { path: p }) : null),
      read: async (f: { path: string }) => written.get(f.path) ?? "",
      getMarkdownFiles: () => [],
      createFolder: async () => {},
      create: async (p: string, t: string) => void written.set(p, t),
      modify: async (f: { path: string }, t: string) => void written.set(f.path, t),
      process: async (f: { path: string }, fn: (t: string) => string) => void written.set(f.path, fn(written.get(f.path) ?? "")),
    },
    workspace: { openLinkText: async () => {}, getLeaf: () => ({ openFile: async () => {} }) },
    metadataCache: { getFirstLinkpathDest: () => null },
  };
  const store = new TaskStore(app as never, () => s);
  store.lists = Object.entries(lists).map(([name, md]) => ({
    name,
    path: `Projects/${name}.md`,
    frontmatter: "",
    preamble: "",
    tasks: parseMarkdown(md, name + ":"),
  })) as unknown as ListInfo[];
  const host = new SubPluginHost(app as never, store, (_, e) => {
    throw e;
  });
  host.load([CORE]);
  setActiveExtensions(host.extensions);
  const contentEl = document.createElement("div");
  document.body.appendChild(contentEl);
  const ctx = new QxViewContext(app as never, contentEl, store, async () => {}, () => {});
  return { ctx, store, app, written, settings: s };
}

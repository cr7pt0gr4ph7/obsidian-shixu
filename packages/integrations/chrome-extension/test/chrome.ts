// The parts of Chrome's interface the extension uses, for tests
import { vi } from "vitest";

type Listener = (...args: any[]) => unknown;

const event = () => {
  const listeners: Listener[] = [];
  return {
    addListener: (l: Listener) => void listeners.push(l),
    removeListener: (l: Listener) => void listeners.splice(listeners.indexOf(l), 1),
    /** Tell all listeners, as Chrome does */
    fire: (...args: unknown[]) => listeners.map((l) => l(...args)),
  };
};

export function fakeChrome() {
  const alarms = new Map<string, unknown>();
  const notices = new Map<string, { title: string; message: string }>();
  let badge = "";
  const chrome = {
    action: {
      onClicked: event(),
      setBadgeText: vi.fn(async ({ text }: { text: string }) => void (badge = text)),
      setBadgeBackgroundColor: vi.fn(async () => {}),
      setTitle: vi.fn(async () => {}),
      setIcon: vi.fn(async (_: { path: Record<number, string> }) => {}),
    },
    alarms: {
      onAlarm: event(),
      get: async (name: string) => alarms.get(name),
      create: async (name: string, how: unknown) => void alarms.set(name, how),
      clear: async (name: string) => alarms.delete(name),
    },
    commands: { onCommand: event(), getAll: vi.fn(async () => [{ name: "capture", shortcut: "Alt+Shift+Q" }]) },
    contextMenus: { onClicked: event(), create: vi.fn(), removeAll: vi.fn((done: () => void) => done()) },
    notifications: {
      onClicked: event(),
      create: vi.fn(async (id: string, notice: { title: string; message: string }) => void notices.set(id, notice)),
      clear: vi.fn(async (id: string) => notices.delete(id)),
      getAll: async () => Object.fromEntries([...notices.keys()].map((id) => [id, true])),
    },
    runtime: {
      getURL: (path: string) => `chrome-extension://extension/${path}`,
      openOptionsPage: vi.fn(async () => {}),
      id: "extension",
      onInstalled: event(),
      onStartup: event(),
      onMessage: event(),
      sendMessage: vi.fn(async (_: unknown): Promise<unknown> => undefined),
    },
    scripting: { executeScript: vi.fn(async (_: unknown): Promise<unknown[]> => []) },
    sidePanel: { open: vi.fn(async () => {}) },
    storage: { local: { setAccessLevel: vi.fn(async () => {}) } },
    tabs: { query: vi.fn(async (_: unknown): Promise<unknown[]> => []), update: vi.fn(async () => {}), create: vi.fn(async () => {}) },
    windows: { getCurrent: async () => ({ id: 7 }) },
  };
  vi.stubGlobal("chrome", chrome);
  return { chrome, alarms, notices, badge: () => badge };
}

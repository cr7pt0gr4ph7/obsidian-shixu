// The parts of the add-on APIs the code under test uses. Events call their listeners through `emit`.
import { vi, type Mock } from "vitest";
import en from "../static/_locales/en/messages.json";

// Named here because the types that `vi.fn` infers have no name outside of Vitest
type Fn<Args extends unknown[], Result> = Mock<(...args: Args) => Result>;
const fn = <Args extends unknown[], Result>(work: (...args: Args) => Result): Fn<Args, Result> => vi.fn(work);

const event = () => {
  const listeners = new Set<(...args: any[]) => unknown>();
  return {
    addListener: (l: (...args: any[]) => unknown) => void listeners.add(l),
    removeListener: (l: (...args: any[]) => unknown) => void listeners.delete(l),
    emit: (...args: any[]) => listeners.forEach((l) => l(...args)),
    listeners,
  };
};

export interface StubOptions {
  messages?: { subject: string; headerMessageId: string; external: boolean }[];
  selection?: string;
}

export function stubBrowser({ messages = [], selection = "" }: StubOptions = {}) {
  const data: Record<string, unknown> = {};
  const alarms = new Map<string, unknown>();
  const session: Record<string, unknown> = {};
  const notices = new Map<string, { title: string; message: string }>();
  const onChanged = event();
  const onMessage = event();
  const stub = {
    data,
    session,
    notices,
    action: {
      setBadgeText: fn(async (_: { text: string | null }) => {}),
      setIcon: fn(async (_: { path: string }) => {}),
      setPopup: fn(async (_: { popup: string }) => {}),
      openPopup: fn(async (_: { windowId?: number }) => {}),
      onClicked: event(),
    },
    messageDisplayAction: { setBadgeText: fn(async (_: { text: string | null }) => {}), setIcon: fn(async (_: { path: string }) => {}), onClicked: event() },
    messageDisplay: { getDisplayedMessages: fn(async () => ({ id: null, messages })) },
    scripting: { executeScript: fn(async () => [{ frameId: 0, result: selection }]) },
    alarms: {
      get: async (name: string) => alarms.get(name),
      create: fn((name: string, info: unknown) => void alarms.set(name, info)),
      clear: fn(async (name: string) => alarms.delete(name)),
      onAlarm: event(),
    },
    menus: { create: fn((_: { id: string; title: string; contexts: string[] }) => {}), onClicked: event() },
    commands: { onCommand: event() },
    tabs: { create: fn(async (_: { url: string; active?: boolean; windowId?: number }) => ({ id: 99 })), remove: fn(async (_: number) => {}) },
    windows: {
      create: fn(async (_: { url: string; type: string }) => ({ id: 42 })),
      remove: fn(async (id: number) => stub.windows.onRemoved.emit(id)),
      onRemoved: event(),
    },
    notifications: {
      create: fn(async (id: string, notice: { title: string; message: string }) => void notices.set(id, notice)),
      clear: fn(async (id: string) => notices.delete(id)),
      onClicked: event(),
    },
    runtime: {
      openOptionsPage: fn(async () => {}),
      onInstalled: event(),
      onStartup: event(),
      onMessage,
      getURL: (path: string) => `moz-extension://test/${path}`,
      // Answered by the background page if a test has loaded it
      sendMessage: fn(async (message: unknown, from: { tab?: { windowId: number } } = {}) => void (await Promise.all([...onMessage.listeners].map((l) => l(message, from))))),
    },
    i18n: { getMessage: (key: keyof typeof en, substitution = "") => en[key].message.replace(/\$\w+\$/, substitution) },
    storage: {
      session: {
        get: async (key: string) => (key in session ? { [key]: structuredClone(session[key]) } : {}),
        set: async (items: Record<string, unknown>) => void Object.assign(session, structuredClone(items)),
        remove: async (key: string) => void delete session[key],
      },
      local: {
        get: async (key: string) => (key in data ? { [key]: structuredClone(data[key]) } : {}),
        set: async (items: Record<string, unknown>) => {
          Object.assign(data, structuredClone(items));
          onChanged.emit(items);
        },
        remove: async (key: string) => {
          delete data[key];
          onChanged.emit({ [key]: {} });
        },
        onChanged,
      },
    },
  };
  vi.stubGlobal("browser", stub);
  return stub;
}

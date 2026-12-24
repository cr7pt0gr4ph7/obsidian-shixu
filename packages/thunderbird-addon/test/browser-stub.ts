// The parts of the add-on APIs the code under test uses. Events call their listeners through `emit`.
import { vi, type Mock } from "vitest";

// Named here because the types that `vi.fn` infers have no name outside of Vitest
type Fn<Args extends unknown[], Result> = Mock<(...args: Args) => Result>;
const fn = <Args extends unknown[], Result>(work: (...args: Args) => Result): Fn<Args, Result> => vi.fn(work);

const event = () => {
  const listeners = new Set<(...args: any[]) => void>();
  return {
    addListener: (l: (...args: any[]) => void) => void listeners.add(l),
    removeListener: (l: (...args: any[]) => void) => void listeners.delete(l),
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
  const onChanged = event();
  const stub = {
    data,
    action: { setBadgeText: fn(async (_: { text: string | null }) => {}), openPopup: fn(async () => {}) },
    messageDisplayAction: { setBadgeText: fn(async (_: { text: string | null }) => {}), onClicked: event() },
    messageDisplay: { getDisplayedMessages: fn(async () => ({ id: null, messages })) },
    scripting: { executeScript: fn(async () => [{ frameId: 0, result: selection }]) },
    alarms: {
      get: async (name: string) => alarms.get(name),
      create: fn((name: string, info: unknown) => void alarms.set(name, info)),
      clear: fn(async (name: string) => alarms.delete(name)),
      onAlarm: event(),
    },
    menus: { create: fn((_: unknown) => {}), onClicked: event() },
    commands: { onCommand: event() },
    runtime: { onInstalled: event(), onStartup: event() },
    i18n: { getMessage: (key: string) => key },
    storage: {
      local: {
        get: async (key: string) => (key in data ? { [key]: structuredClone(data[key]) } : {}),
        set: async (items: Record<string, unknown>) => {
          Object.assign(data, structuredClone(items));
          onChanged.emit(items);
        },
      },
      onChanged,
    },
  };
  vi.stubGlobal("browser", stub);
  return stub;
}

import { expect, it, vi } from "vitest";
import { wakeWhileWaiting } from "#webextension-client/alarm";

it("runs one alarm while tasks wait", async () => {
  const set = new Map<string, unknown>();
  const alarms = { get: async (name: string) => set.get(name), create: vi.fn((name: string, info: unknown) => void set.set(name, info)), clear: async (name: string) => set.delete(name) };
  await wakeWhileWaiting(alarms, "send", true);
  await wakeWhileWaiting(alarms, "send", true);
  expect(alarms.create).toHaveBeenCalledExactlyOnceWith("send", { periodInMinutes: 1 });
  await wakeWhileWaiting(alarms, "send", false);
  expect(set.size).toBe(0);
});

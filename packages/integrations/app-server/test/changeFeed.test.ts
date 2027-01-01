import type { StreamEvent } from "@quiet-tasks/app-client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ChangeFeed, COLLECT_MS } from "#app-server/changeFeed";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("collects changes, and tells only of real ones while an app listens", () => {
  const sent: StreamEvent[] = [];
  const now = { state: "a", heard: true };
  const feed = new ChangeFeed({ state: () => now.state, today: () => "2026-03-01", heard: () => now.heard, send: (e) => sent.push(e) }, "run");
  expect(feed.ready()).toEqual({ event: "ready", data: { revision: "run-1", today: "2026-03-01" } });
  feed.check();
  vi.advanceTimersByTime(COLLECT_MS);
  expect(sent).toEqual([]);
  for (const state of ["b", "c"]) {
    now.state = state;
    feed.check();
  }
  vi.advanceTimersByTime(COLLECT_MS);
  expect(sent).toEqual([{ event: "change", data: { revision: "run-2" } }]);
  now.heard = false;
  now.state = "d";
  feed.check();
  expect(vi.getTimerCount()).toBe(0);
  now.heard = true;
  feed.check();
  feed.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

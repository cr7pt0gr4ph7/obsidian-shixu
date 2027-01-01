import * as crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { KEYS_PER_APP, RequestKeys } from "#app-server/requestKeys";

function setup() {
  let value: unknown = null;
  const storage = { load: () => value, save: (v: unknown) => ((value = JSON.parse(JSON.stringify(v))), true) };
  return () => new RequestKeys(storage, crypto);
}

describe("keys of requests", () => {
  it("does a repeated request once, also after a restart and with its fields in another order", async () => {
    const open = setup();
    const act = vi.fn(() => "task");
    expect(await open().once("app", "tasks", "k", { a: 1, b: { c: 2, d: 3 } }, act)).toEqual({ result: "task", replayed: false });
    expect(await open().once("app", "tasks", "k", { b: { d: 3, c: 2 }, a: 1 }, act)).toEqual({ result: "task", replayed: true });
    expect(act).toHaveBeenCalledOnce();
  });

  it("refuses a key with other content, but not another app's", async () => {
    const keys = setup()();
    await keys.once("app", "tasks", "k", { a: 1 }, () => "1");
    await expect(keys.once("app", "tasks", "k", { a: 2 }, () => "2")).rejects.toMatchObject({ code: "idempotency-conflict" });
    expect(await keys.once("other", "tasks", "k", { a: 2 }, () => "2")).toEqual({ result: "2", replayed: false });
  });

  it("leaves the key free when adding fails, and forgets the oldest and disconnected apps' keys", async () => {
    const keys = setup()();
    await expect(keys.once("app", "tasks", "k", {}, () => Promise.reject(new Error("full")))).rejects.toThrow("full");
    const add = (key: string) => keys.once("app", "tasks", key, {}, () => key);
    for (let i = 0; i <= KEYS_PER_APP; i++) await add(`k${i}`);
    expect((await add("k1")).replayed).toBe(true);
    expect((await add("k0")).replayed).toBe(false);
    keys.forget("app");
    expect((await add("k5")).replayed).toBe(false);
  });
});

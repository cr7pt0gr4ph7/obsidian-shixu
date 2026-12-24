import * as crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { ConnectedApps } from "#obsidian-plugin/features/external-apps/connectedApps";

function setup(saved: unknown = null) {
  const box = { value: saved, saves: 0, day: "2026-03-01" };
  const storage = { load: () => box.value, save: (v: unknown) => ((box.value = JSON.parse(JSON.stringify(v))), box.saves++, true) };
  return { box, open: () => new ConnectedApps(storage, crypto, () => box.day) };
}

describe("connected apps", () => {
  it("is off without apps at first, also after unreadable storage", () => {
    for (const saved of [null, "x", { enabled: "yes", apps: 3 }, { apps: [null, { id: "a" }] }]) {
      const apps = setup(saved).open();
      expect(apps.enabled).toBe(false);
      expect(apps.list).toEqual([]);
    }
  });

  it("knows an app by its token after a restart and never stores the token", () => {
    const { box, open } = setup();
    const { app, token } = open().add("Thunderbird");
    expect(JSON.stringify(box.value)).not.toContain(token);
    expect(open().find(token)).toMatchObject({ id: app.id, name: "Thunderbird" });
    expect(open().find(token + "x")).toBeNull();
    expect(open().find(app.tokenHash)).toBeNull();
  });

  it("revokes one app and keeps the others", () => {
    const { open } = setup();
    const apps = open();
    const a = apps.add("Chrome");
    const b = apps.add("Chrome");
    apps.revoke(a.app.id);
    expect(open().find(a.token)).toBeNull();
    expect(open().find(b.token)?.id).toBe(b.app.id);
  });

  it("notes the day of the last use, saving at most once a day", () => {
    const { box, open } = setup();
    const apps = open();
    const { token } = apps.add("Chrome");
    const before = box.saves;
    apps.used(apps.find(token)!);
    apps.used(apps.find(token)!);
    expect(box.saves).toBe(before + 1);
    box.day = "2026-03-02";
    apps.used(apps.find(token)!);
    expect(open().list[0].lastUsedOn).toBe("2026-03-02");
  });
});

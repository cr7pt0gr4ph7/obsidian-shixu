import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { MemoryStorage } from "#obsidian-browser/vault/memory";
import { zipVault } from "#obsidian-browser/vault/zip";

describe("zipVault", () => {
  it("packs the files in their folders with their names, without hidden ones", async () => {
    const storage = new MemoryStorage();
    storage.put("Projects/Größe.md", "ä 你好 🌿");
    storage.put("计划/🌿 Garden.md", "");
    await storage.write("photo.png", new Uint8Array([0, 255, 7]));
    storage.put(".obsidian/app.json", "{}");
    storage.put(".trash/Old.md", "old");
    const files = unzipSync(await zipVault(storage));
    expect(Object.keys(files).sort()).toEqual(["Projects/Größe.md", "photo.png", "计划/🌿 Garden.md"]);
    expect(strFromU8(files["Projects/Größe.md"])).toBe("ä 你好 🌿");
    expect([...files["photo.png"]]).toEqual([0, 255, 7]);
  });

  it("takes files with dates that a ZIP file can't hold, and an empty vault", async () => {
    const storage = new MemoryStorage();
    expect(unzipSync(await zipVault(storage))).toEqual({});
    storage.put("old.md", "a", 0);
    storage.put("far.md", "b", Date.UTC(2200, 0));
    expect(Object.keys(unzipSync(await zipVault(storage)))).toHaveLength(2);
  });
});

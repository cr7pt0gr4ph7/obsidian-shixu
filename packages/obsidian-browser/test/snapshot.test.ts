import { describe, expect, it, vi } from "vitest";
import { MemoryStorage } from "#obsidian-browser/vault/memory";

describe("the snapshot of a MemoryStorage", () => {
  it("restores files, dates and empty folders after it was kept as JSON", async () => {
    const storage = new MemoryStorage();
    storage.put("a/Note.md", "\uFEFFä 🌿", 5);
    storage.put("a/Note.md", "\uFEFFä 🌿!", 9);
    storage.put("b.bin", new Uint8Array([255, 0, 128]), 7);
    await storage.mkdir("empty");
    const restored = MemoryStorage.restore(JSON.parse(JSON.stringify(storage.snapshot())));
    expect(restored.snapshot()).toEqual(storage.snapshot());
    expect(await restored.stat("a/Note.md")).toEqual(await storage.stat("a/Note.md"));
    expect([...(await restored.read("b.bin"))]).toEqual([255, 0, 128]);
    expect([...(await restored.read("a/Note.md"))]).toEqual([...(await storage.read("a/Note.md"))]);
    expect((await restored.stat("empty"))?.type).toBe("folder");
  });

  it("does not accept anything else", () => {
    for (const bad of [{}, null, [["a.md"]], [["a.md", "text"]], [[1, null]], [["a.md", [{ base64: "%" }, 1, 1]]], [["a.md", [null, 1, 1]]]]) {
      expect(() => MemoryStorage.restore(bad as never), JSON.stringify(bad)).toThrow();
    }
  });

  it("reports changes, but not writing the same again", async () => {
    const storage = new MemoryStorage();
    const encodeText = (text: string) => new TextEncoder().encode(text);
    const onChange = (storage.onChange = vi.fn());
    const isReported = async (action: () => Promise<unknown>) => {
      onChange.mockClear();
      await action();
      return onChange.mock.calls.length > 0;
    };
    expect(await isReported(() => storage.write("a.md", encodeText("1")))).toBe(true);
    expect(await isReported(() => storage.write("a.md", encodeText("1")))).toBe(false);
    expect(await isReported(() => storage.write("a.md", encodeText("2")))).toBe(true);
    expect(await isReported(() => storage.mkdir("folder"))).toBe(true);
    expect(await isReported(() => storage.rename("a.md", "folder/a.md"))).toBe(true);
    expect(await isReported(() => storage.trash("folder/a.md"))).toBe(true);
    expect(await isReported(() => storage.remove("folder"))).toBe(true);
  });
});

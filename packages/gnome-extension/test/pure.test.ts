import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parsePo, writeMo } from "../scripts/gettext.mjs";
import { parseQueue, serializeQueue } from "../src/core/queue.js";
import { oneLine } from "../src/core/tasks.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file: string) => readFileSync(root + file, "utf8");

describe("oneLine", () => {
  // @tg: verifies:: [[openspec:gnome-extension#Task text is plain text#Links and markup]]
  it.each([
    ["Fix <b>bold</b> &amp; so on", "Fix <b>bold</b> &amp; so on"],
    ["Two\nlines\u2028here", "Two lines here"],
  ])("%j", (title, expected) => expect(oneLine(title)).toBe(expected));
});

describe("queue", () => {
  it("reads back what it writes", () => {
    const queue = [{ id: "1", text: "任务", typedOn: "2026-12-24", rejected: true }];
    expect(parseQueue(serializeQueue(queue))).toEqual(queue);
  });
  it.each(["", "{", "null", "{}", '[null, 1, {"id": 1}]'])("reads %j as empty", (json) => expect(parseQueue(json)).toEqual([]));
});

describe("translations", () => {
  const messages = parsePo(read("po/zh.po")).filter((m) => m.id);
  // @tg: verifies:: [[openspec:gnome-extension#Language of the extension#Chinese desktop]]
  it("has every text of the source, and no others", () => {
    const used = globSync("src/**/*.js", { cwd: root })
      .flatMap((file) => [...read(file).matchAll(/(?:\b_|\bngettext)\(\s*'([^']+)'/g)])
      .map((match) => match[1]);
    expect(messages.map((m) => m.id).sort()).toEqual([...new Set(used)].sort());
    expect(messages.filter((m) => m.translations.length === 0 || m.translations.some((t) => !t))).toEqual([]);
  });

  it("writes a catalog with its strings sorted by key", () => {
    const mo = writeMo([
      { id: "b", translations: ["乙"] },
      { id: "a", plural: "as", translations: ["甲"] },
    ]);
    const at = (table: number, i: number) => {
      const entry = mo.readUInt32LE(table) + i * 8;
      const start = mo.readUInt32LE(entry + 4);
      return mo.subarray(start, start + mo.readUInt32LE(entry)).toString();
    };
    expect([mo.readUInt32LE(0), mo.readUInt32LE(8)]).toEqual([0x950412de, 2]);
    expect([at(12, 0), at(16, 0), at(12, 1), at(16, 1)]).toEqual(["a\0as", "甲", "b", "乙"]);
  });
});

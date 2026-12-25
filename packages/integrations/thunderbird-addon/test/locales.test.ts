import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import en from "../static/_locales/en/messages.json";
import zh from "../static/_locales/zh/messages.json";

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

// @tg: verifies:: [[openspec:thunderbird-extension#Language and look#Chinese Thunderbird]]
it("has every text in English and Chinese, with the same placeholders", () => {
  expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  for (const [key, { message }] of Object.entries(en)) {
    const other = (zh as Record<string, { message: string }>)[key].message;
    expect(other.trim(), key).not.toBe("");
    expect(other.match(/\$\w+\$/g), key).toEqual(message.match(/\$\w+\$/g));
  }
});

it("uses every text", () => {
  const code = readdirSync(new URL("../src", import.meta.url)).map((f) => read(`src/${f}`)).join("\n") + read("static/manifest.json");
  for (const key of Object.keys(en)) expect(code.includes(`"${key}"`) || code.includes(`__MSG_${key}__`), key).toBe(true);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Permissions#Access asked for]]
it("asks for no more access than it needs", () => {
  const manifest = JSON.parse(read("static/manifest.json"));
  expect(manifest.permissions).toEqual(["alarms", "menus", "messagesRead", "notifications", "scripting", "storage"]);
  expect(manifest.host_permissions).toEqual(["http://127.0.0.1/*"]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Every tab]]
it("shows its button in every space of Thunderbird", () => {
  expect(JSON.parse(read("static/manifest.json")).action.allowed_spaces).toEqual([]);
});

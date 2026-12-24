import { expect, it } from "vitest";
import manifest from "../../../manifest.json";
import { fullCommandId, PLUGIN_ID } from "#obsidian-plugin/view/headerCommands";

it("looks hotkeys up under the plugin's id from manifest.json", () => {
  expect(PLUGIN_ID).toBe(manifest.id);
  expect(fullCommandId("view-undo")).toBe(`${manifest.id}:view-undo`);
});

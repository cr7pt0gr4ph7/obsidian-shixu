import { describe, expect, it } from "vitest";
import { insertNewList } from "#task-store/lists/order";

// @tg: verifies:: [[openspec:task-lists#Duplicate and new list files]]
describe("the place of a new list", () => {
  it.each([
    ["without a folder", ["Inbox", "Work/a"], "Garden", ["Garden", "Inbox", "Work/a"]],
    ["as the first list", [], "Garden", ["Garden"]],
    ["in a new folder", ["Inbox", "Work/a"], "Home/x", ["Home/x", "Inbox", "Work/a"]],
    ["in an existing folder", ["Inbox", "Work/b", "Home/x", "Work/a"], "Work/c", ["Inbox", "Work/c", "Work/b", "Home/x", "Work/a"]],
    ["in the innermost existing folder", ["Work/a", "Inbox", "Work/Admin/x"], "Work/Admin/y", ["Work/a", "Inbox", "Work/Admin/y", "Work/Admin/x"]],
    ["in a new subfolder of an existing folder", ["Inbox", "Work/a"], "Work/Admin/y", ["Inbox", "Work/Admin/y", "Work/a"]],
    ["beside a folder whose name only starts the same", ["Inbox", "Workshop/a"], "Work/b", ["Work/b", "Inbox", "Workshop/a"]],
    ["with a stale entry of its name", ["Inbox", "Garden"], "Garden", ["Garden", "Inbox"]],
  ])("%s", (_, names, name, expected) => {
    expect(insertNewList(names, name)).toEqual(expected);
  });
});

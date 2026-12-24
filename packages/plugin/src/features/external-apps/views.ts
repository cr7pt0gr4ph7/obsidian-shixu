// The lists of tasks apps can ask for, as the plugin shows them
import { LIMITS, type Lists, type Task, type View, type ViewName } from "@quiet-tasks/app-client";
import { Refusal } from "@quiet-tasks/app-client/refusal";
import { defaultListName } from "#obsidian-plugin/entry";
import { validChoice } from "@quiet-tasks/task-views/contexts";
import { contextFilter, dayProgress, rowsOnDay, sortForDay, sortModeOf, type DayRow } from "@quiet-tasks/task-views/today";
import { tr } from "@quiet-tasks/i18n";
import { listTitle } from "@quiet-tasks/task-store/lists/folders";
import { today } from "@quiet-tasks/utilities/dates";
import { sortItems } from "@quiet-tasks/task-views/sidebarSort";
import { isOpenStatus } from "#obsidian-plugin/statuses";
import type { TaskStore } from "#obsidian-plugin/store";
import { isOverdue } from "@quiet-tasks/task-parser/taskDates";
import { smartSort } from "@quiet-tasks/task-views/order";

/** The rows of today's card in the Today panel, open and closed */
function todayRows(store: TaskStore): DayRow[] {
  const inContext = contextFilter(store.getSettings());
  return rowsOnDay(store.lists, today(), true, true, store.dayOffTag()).filter((r) => inContext(r.task));
}

/** Today's progress as the Today panel counts it */
export function todayProgress(store: TaskStore, rows = todayRows(store)): View["progress"] {
  const { done, total } = dayProgress(rows, today(), store.dayOffTag(), (t) => store.deps.isActionable(t));
  return { done, total };
}

function chosenContext(store: TaskStore): string | null {
  const { activeContext, contexts } = store.getSettings();
  const choice = validChoice(activeContext, contexts || []);
  return !choice ? null : choice.kind === "context" ? choice.name : tr("view.unassigned");
}

// @tg: implements:: [[openspec:external-apps#Views for apps]]
export function viewOf(store: TaskStore, view: ViewName, listName: string | null, completed: boolean, toApp: (r: DayRow) => Task): Omit<View, "revision"> {
  const settings = store.getSettings();
  const mode = sortModeOf(settings);
  const day = todayRows(store);
  let open: DayRow[];
  let closed: DayRow[] = [];
  if (view === "list") {
    const list = store.list(listName ?? "");
    if (!list) throw new Refusal("unknown-list", `No list "${listName}"`);
    const inContext = contextFilter(settings);
    const rows = smartSort(list.tasks.filter(inContext).map((task) => ({ list, task })), mode);
    open = rows.filter((r) => isOpenStatus(r.task.status));
    closed = rows.filter((r) => !isOpenStatus(r.task.status));
  } else {
    open = sortForDay(day.filter((r) => isOpenStatus(r.task.status)), mode);
    if (view === "overdue") open = open.filter((r) => isOverdue(r.task));
    else closed = smartSort(day.filter((r) => !isOpenStatus(r.task.status)), mode);
  }
  const cut = (rows: DayRow[]) => rows.slice(0, LIMITS.tasks).map(toApp);
  return {
    view,
    list: view === "list" ? listName : null,
    today: today(),
    context: chosenContext(store),
    tasks: cut(open),
    ...(completed ? { completed: cut(closed) } : {}),
    truncated: open.length > LIMITS.tasks || (completed && closed.length > LIMITS.tasks),
    progress: todayProgress(store, day),
  };
}

/** The lists in the order of the sidebar, which can depend on the open tasks inside the chosen context */
// @tg: implements:: [[openspec:external-apps#Vault and lists for apps]]
export function listsOf(store: TaskStore): Lists {
  const settings = store.getSettings();
  const inContext = contextFilter(settings);
  const lists = sortItems(store.lists, settings.listSort ?? "manual", (l) => l.name, (l) => l.tasks.filter((t) => isOpenStatus(t.status) && inContext(t)).length);
  return {
    lists: lists.map((l) => ({ name: l.name, title: listTitle(l.name), open: l.tasks.filter((t) => isOpenStatus(t.status)).length })),
    defaultList: defaultListName(store),
  };
}

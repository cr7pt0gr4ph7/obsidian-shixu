// Stats and review dashboard data: four KPI cards (with week-over-week and 30-day daily average), 14/30-day trend,
// quadrant distribution, list progress and this week's completed log (shown by StatsBoard.svelte), plus the
// Markdown daily/weekly/monthly reports
import { addDays, fmtDate, fmtMonth, overdueDays, pad, parseDate, parseDateOrToday, today, weekdayShort } from "./parser/dates";
import { tr } from "./i18n";
import { TaskNode, TaskStore } from "./store";

// @tg: implements:: [[openspec:statistics-and-reports#Daily report]]
export function buildDailyMarkdownReport(store: TaskStore): string {
  const now = today();
  const nowDate = parseDateOrToday(now);
  const tomorrow = fmtDate(addDays(nowDate, 1));
  const doneToday: { list: string; t: TaskNode }[] = [];
  const openToday: { list: string; t: TaskNode }[] = [];
  const nextTomorrow: { list: string; t: TaskNode }[] = [];

  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (t.status === "x" && t.completedAt === now) doneToday.push({ list: l.name, t });
      else if (t.status === " " && t.due && t.due <= now) openToday.push({ list: l.name, t });
      else if (t.status === " " && t.due === tomorrow) nextTomorrow.push({ list: l.name, t });
    }
  }

  const lines: string[] = [
    tr("stats.dailyReport", { now, weekday: weekdayShort(nowDate.getDay()) }),
    "",
    tr("stats.dailySummary", { done: doneToday.length, open: openToday.length }),
    "",
    tr("stats.dailyDoneHeading"),
  ];
  if (!doneToday.length) lines.push(tr("stats.dailyNoneDone"));
  else for (const x of doneToday) lines.push(`- [x] [${x.list}] ${x.t.title}`);

  lines.push("", tr("stats.dailyOpenHeading"));
  if (!openToday.length) lines.push(tr("stats.dailyAllCleared"));
  else {
    for (const x of openToday) {
      const flag = x.t.important && x.t.urgent ? tr("stats.flagImportantUrgent") : x.t.important ? tr("stats.flagImportant") : "";
      lines.push(`- [ ] [${x.list}] ${x.t.title}${flag}`);
    }
  }

  lines.push("", tr("stats.dailyTomorrowHeading", { tomorrow }));
  if (!nextTomorrow.length) lines.push(tr("stats.nothingScheduled"));
  else for (const x of nextTomorrow) lines.push(`- [ ] [${x.list}] ${x.t.title}${x.t.time ? ` ${x.t.time}` : ""}`);

  return lines.join("\n");
}

// @tg: implements:: [[openspec:statistics-and-reports#Weekly report]]
export function buildWeeklyMarkdownReport(store: TaskStore): string {
  const now = today();
  const nowDate = parseDateOrToday(now);
  const weekStartDate = addDays(nowDate, -((nowDate.getDay() + 6) % 7));
  const weekStart = fmtDate(weekStartDate);
  const weekEnd = fmtDate(addDays(weekStartDate, 6));
  const nextWeekEnd = fmtDate(addDays(weekStartDate, 13));

  const doneByList = new Map<string, TaskNode[]>();
  const nextWeekPlan: { list: string; t: TaskNode }[] = [];
  let totalDone = 0;

  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (t.status === "x" && t.completedAt && t.completedAt >= weekStart && t.completedAt <= weekEnd) {
        if (!doneByList.has(l.name)) doneByList.set(l.name, []);
        doneByList.get(l.name)?.push(t);
        totalDone++;
      } else if (t.status === " " && t.due && t.due > weekEnd && t.due <= nextWeekEnd) {
        nextWeekPlan.push({ list: l.name, t });
      }
    }
  }

  const lines: string[] = [
    tr("stats.weeklyReport", { weekStart, weekEnd }),
    "",
    tr("stats.weeklySummary", { totalDone, planned: nextWeekPlan.length }),
    "",
    tr("stats.weeklyDoneHeading"),
  ];
  if (!totalDone) {
    lines.push(tr("stats.weeklyNoneDone"));
  } else {
    for (const [listName, items] of doneByList.entries()) {
      lines.push(tr("stats.reportListHeading", { listName, n: items.length }));
      for (const t of items) lines.push(tr("stats.weeklyDoneItem", { title: t.title, completedAt: t.completedAt }));
    }
  }

  lines.push("", tr("stats.weeklyNextHeading"));
  if (!nextWeekPlan.length) lines.push(tr("stats.nothingScheduled"));
  else for (const x of nextWeekPlan) lines.push(tr("stats.nextWeekItem", { list: x.list, title: x.t.title, due: x.t.due }));

  return lines.join("\n");
}

// @tg: implements:: [[openspec:statistics-and-reports#Monthly report]]
export function buildMonthlyMarkdownReport(store: TaskStore, year: number, monthIndex: number): string {
  const prefix = `${year}-${pad(monthIndex + 1)}-`;
  const doneByList = new Map<string, TaskNode[]>();
  const activeDates = new Set<string>();
  let totalDone = 0;

  for (const l of store.lists) {
    for (const t of l.tasks) {
      const ref = t.status === "x" ? (t.completedAt || t.due) : null;
      if (ref && ref.startsWith(prefix)) {
        if (!doneByList.has(l.name)) doneByList.set(l.name, []);
        doneByList.get(l.name)?.push(t);
        activeDates.add(ref);
        totalDone++;
      }
    }
  }

  const lines: string[] = [
    tr("stats.monthlyReport", { month: fmtMonth(year, monthIndex) }),
    "",
    tr("stats.monthlySummary", { totalDone, size: activeDates.size }),
    "",
    tr("stats.monthlyDoneHeading"),
  ];

  if (!totalDone) {
    lines.push(tr("stats.monthlyNoneDone"));
  } else {
    for (const [listName, items] of doneByList.entries()) {
      items.sort((a, b) => (a.completedAt || a.due || "").localeCompare(b.completedAt || b.due || ""));
      lines.push(tr("stats.reportListHeading", { listName, n: items.length }));
      for (const t of items) {
        const d = t.completedAt || t.due || "";
        lines.push(tr("stats.monthlyDoneItem", { title: t.title, d }));
      }
    }
  }
  return lines.join("\n");
}

export interface StatsKpi {
  label: string;
  value: string;
  sub: string;
  icon: string;
  tone: "green" | "purple" | "orange" | "blue";
}

export interface StatsTrendDay {
  date: string;
  /** Axis label; empty for the days between labels on the 30-day chart */
  label: string;
  count: number;
  /** Whether the count is printed above the bar */
  showValue: boolean;
  /** CSS height of the bar */
  height: string;
}

export interface StatsQuadrant {
  name: string;
  count: number;
  color: string;
  /** Share of the open tasks, in percent */
  pct: number;
  /** Width in the stacked bar, in percent */
  width: number;
}

export interface StatsList {
  name: string;
  color: string;
  icon: string;
  open: number;
  done: number;
  done30: number;
  /** Tasks completed in the last 30 days out of those plus the open ones, in percent */
  pct: number;
}

export interface StatsLogDay {
  date: string;
  /** "MM-DD weekday" */
  label: string;
  items: { title: string; color: string }[];
}

export interface StatsData {
  now: string;
  subtitle: string;
  kpis: StatsKpi[];
  trendDays: 14 | 30;
  trend: StatsTrendDay[];
  quadrants: StatsQuadrant[];
  lists: StatsList[];
  /** Days of the current week with completed tasks, newest first */
  log: StatsLogDay[];
}

/** Everything the statistics board shows, computed from the store as of `now` */
// @tg: implements:: [[openspec:statistics-and-reports#KPI cards]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:statistics-and-reports#Streak and open tasks cards]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:statistics-and-reports#Trend chart]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:statistics-and-reports#Quadrant distribution and list progress]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:statistics-and-reports#This week's log]] {reviewed: "fp:389f3dbc9344"}
// @tg: implements:: [[openspec:contexts#Counts in a chosen context]]
export function computeStats(
  store: TaskStore,
  trendDays: 14 | 30 = 14,
  now = today(),
  /** Only count the top-level tasks it accepts (the chosen context) */
  counted: (t: TaskNode) => boolean = () => true
): StatsData {
  const nowDate = parseDateOrToday(now);
  const weekStartDate = addDays(nowDate, -((nowDate.getDay() + 6) % 7));
  const weekStart = fmtDate(weekStartDate);
  const lastWeekStart = fmtDate(addDays(weekStartDate, -7));
  const lastWeekEnd = fmtDate(addDays(weekStartDate, -1));
  const cutoff30 = fmtDate(addDays(nowDate, -29));

  let totalOpen = 0;
  let totalDone = 0;
  let doneToday = 0;
  let doneThisWeek = 0;
  let doneLastWeek = 0;
  let doneLast30 = 0;
  let openToday = 0;
  let overdueCount = 0;
  const doneByDay = new Map<string, number>();
  const recentDoneByDay = new Map<string, { list: string; task: TaskNode }[]>();
  const quadCounts = [0, 0, 0, 0];

  for (const l of store.lists) {
    for (const t of l.tasks) {
      if (!counted(t)) continue;
      if (t.status === " ") {
        totalOpen++;
        if (t.due && t.due <= now) openToday++;
        if (t.postponed > 0 || overdueDays(t.due, now) > 0) overdueCount++;
        if (t.important && t.urgent) quadCounts[0]++;
        else if (t.important) quadCounts[1]++;
        else if (t.urgent) quadCounts[2]++;
        else quadCounts[3]++;
      } else if (t.status === "x") {
        totalDone++;
        if (t.completedAt) {
          doneByDay.set(t.completedAt, (doneByDay.get(t.completedAt) || 0) + 1);
          if (t.completedAt === now) doneToday++;
          if (t.completedAt >= cutoff30 && t.completedAt <= now) doneLast30++;
          if (t.completedAt >= weekStart && t.completedAt <= now) {
            doneThisWeek++;
            if (!recentDoneByDay.has(t.completedAt)) recentDoneByDay.set(t.completedAt, []);
            recentDoneByDay.get(t.completedAt)?.push({ list: l.name, task: t });
          } else if (t.completedAt >= lastWeekStart && t.completedAt <= lastWeekEnd) {
            doneLastWeek++;
          }
        }
      }
    }
  }

  // Days in a row with completed tasks, ending today (or yesterday, while nothing is done today yet)
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const dStr = fmtDate(addDays(nowDate, -i));
    if ((doneByDay.get(dStr) || 0) > 0) streak++;
    else if (i === 0) continue;
    else break;
  }

  const avg30 = (doneLast30 / 30).toFixed(1);
  const weekday = weekdayShort(nowDate.getDay());

  const todayTotal = doneToday + openToday;
  const todayRate = todayTotal ? Math.round((doneToday / todayTotal) * 100) : 0;
  const weekDiff = doneThisWeek - doneLastWeek;
  const diff = weekDiff > 0 ? `+${weekDiff}` : String(weekDiff);
  const weekSub =
    doneLastWeek === 0
      ? tr("stats.last30Summary", { doneLast30, avg30 })
      : weekDiff === 0
        ? tr("stats.weekSame", { doneLast30 })
        : tr("stats.weekDiff", { diff, doneLast30 });

  const kpis: StatsKpi[] = [
    { label: tr("stats.doneToday"), value: `${doneToday}`, sub: tr("stats.todayProgress", { todayRate, openToday }), icon: "check-circle-2", tone: "green" },
    { label: tr("stats.doneThisWeek"), value: `${doneThisWeek}`, sub: weekSub, icon: "calendar-days", tone: "purple" },
    {
      label: tr("stats.streak"),
      value: tr("stats.streakDays", { count: streak }),
      sub: streak > 0 ? tr("stats.keepUpTheSteadyPace") : tr("stats.streakEmpty"),
      icon: "flame",
      tone: "orange",
    },
    {
      label: tr("stats.openTasks"),
      value: `${totalOpen}`,
      sub: overdueCount > 0 ? tr("stats.postponedCount", { overdueCount }) : tr("stats.noBacklog"),
      icon: "inbox",
      tone: "blue",
    },
  ];

  const days: { date: string; label: string; count: number }[] = [];
  let maxDay = 1;
  for (let i = trendDays - 1; i >= 0; i--) {
    const d = addDays(nowDate, -i);
    const ds = fmtDate(d);
    const c = doneByDay.get(ds) || 0;
    if (c > maxDay) maxDay = c;
    const showLbl = trendDays === 14 || i % 5 === 0 || i === 0;
    days.push({ date: ds, label: showLbl ? `${d.getMonth() + 1}/${d.getDate()}` : "", count: c });
  }
  const trend = days.map((d) => ({
    ...d,
    showValue: d.count > 0 && (trendDays === 14 || d.count >= maxDay * 0.6),
    height: d.count > 0 ? `${Math.max(10, Math.round((d.count / maxDay) * 100))}%` : "4px",
  }));

  const quadTotal = quadCounts.reduce((a, b) => a + b, 0) || 1;
  const quadrants = [
    { name: tr("stats.quadrant1"), count: quadCounts[0], color: "#e11d48" },
    { name: tr("stats.quadrant2"), count: quadCounts[1], color: "#d97706" },
    { name: tr("stats.quadrant3"), count: quadCounts[2], color: "#2563eb" },
    { name: tr("stats.quadrant4"), count: quadCounts[3], color: "#94a3b8" },
  ].map((q) => ({ ...q, pct: totalOpen ? Math.round((q.count / totalOpen) * 100) : 0, width: (q.count / quadTotal) * 100 }));

  const lists = store.lists.map((l) => {
    const tasks = l.tasks.filter(counted);
    const open = tasks.filter((t) => t.status === " ").length;
    const done = tasks.filter((t) => t.status === "x").length;
    const done30 = tasks.filter((t) => t.status === "x" && t.completedAt && t.completedAt >= cutoff30).length;
    const total = open + done30;
    const pct = total ? Math.round((done30 / total) * 100) : done > 0 ? 100 : 0;
    return { name: l.name, color: store.colorOf(l.name), icon: store.iconOf(l.name), open, done, done30, pct };
  });

  const log = [...recentDoneByDay.keys()]
    .sort((a, b) => b.localeCompare(a))
    .map((date) => {
      const dObj = parseDate(date);
      return {
        date,
        label: `${date.slice(5)} ${dObj ? weekdayShort(dObj.getDay()) : ""}`,
        items: (recentDoneByDay.get(date) ?? []).map((it) => ({ title: it.task.title, color: store.colorOf(it.list) })),
      };
    });

  return { now, subtitle: tr("stats.subtitle", { now, weekday, avg30, totalDone }), kpis, trendDays, trend, quadrants, lists, log };
}

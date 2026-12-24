<script lang="ts">
  // "Recently deleted": the kept tasks by day of deletion, newest first, each with "Restore" and "Delete forever"
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
  import { tr } from "@quiet-tasks/i18n";
  import { localStamp, daysLeft } from "@quiet-tasks/task-store/history/file";
  import { entryDay, entryKey, type DeletedEntry } from "@quiet-tasks/task-store/history/deleted";
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { icon, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { deletedEmptyMessage, openDeletedMenu, purgeDeleted, restoreDeleted } from "#obsidian-plugin/view/history";

  // @tg: implements:: [[openspec:recently-deleted#Recently deleted section]]
  // @tg: implements:: [[openspec:mobile#Recently deleted on phones]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const t = tr as (key: string, options?: Record<string, unknown>) => string;

  interface Row {
    key: string;
    entry: DeletedEntry;
    title: string;
    due: string | null;
    list: string;
    color: string | null;
    subtasks: number;
    left: number | null;
  }

  const days = $derived.by(() => {
    void ctx.rev;
    const today = localStamp().day;
    const retention = ctx.store.deleted.retention;
    const q = ctx.historyQuery.trim().toLowerCase();
    const byDay = new Map<string, Row[]>();
    const seen = new Map<string, number>();
    for (const entry of [...ctx.deletedEntries].reverse()) {
      const node = parseMarkdown(entry.lines.join("\n"))[0];
      if (!node) continue;
      if (q && !node.title.toLowerCase().includes(q)) continue;
      const base = entryKey(entry);
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      const day = entryDay(entry);
      const rows = byDay.get(day) ?? [];
      rows.push({
        key: `${base}#${n}`,
        entry,
        title: node.title,
        due: node.due,
        list: entry.list,
        color: ctx.store.list(entry.list) ? ctx.store.colorOf(entry.list) : null,
        subtasks: node.children.length,
        left: retention === "off" ? null : daysLeft(day, today, retention),
      });
      byDay.set(day, rows);
    }
    return [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([day, rows]) => ({ day, rows }));
  });
</script>

<div class="qx-history qx-deleted" data-scroll-key="deleted:main">
  {#if !days.length}
    <Empty icon="trash-2" text={ctx.historyQuery.trim() ? tr("history.noMatches") : deletedEmptyMessage(ctx)} />
  {:else}
    {#each days as d (d.day)}
      <div class="qx-history-day" data-day={d.day}>
        <div class="qx-history-day-head">{d.day}</div>
        {#each d.rows as r (r.key)}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            class="qx-history-row qx-deleted-row"
            data-title={r.title}
            oncontextmenu={(ev) => openDeletedMenu(ctx, r.entry, ev)}
            {@attach longPress((pos) => openDeletedMenu(ctx, r.entry, pos))}
          >
            <div class="qx-history-main">
              <div class="qx-history-title">{r.title}</div>
              <div class="qx-history-meta">
                {#if r.due}<span class="qx-history-date">{humanDate(r.due)}</span>{/if}
                <span class="qx-history-list {r.color ? listColorClass(r.color) : 'is-gone'}" style:--qx-c={r.color ? listColorVar(r.color) : undefined}
                  >{r.list}</span
                >
                {#if r.subtasks}<span class="qx-history-subtasks">{t("deleted.subtasks", { count: r.subtasks })}</span>{/if}
                {#if r.entry.parent}<span class="qx-history-parent">{t("deleted.subtaskOf", { parent: r.entry.parent })}</span>{/if}
                {#if r.left !== null}<span class="qx-history-left">{t("deleted.daysLeft", { count: r.left })}</span>{/if}
              </div>
            </div>
            <div class="qx-history-actions">
              <button class="qx-btn qx-restore-btn" {@attach tooltip(tr("deleted.restore"))} onclick={() => void restoreDeleted(ctx, r.entry)}
                ><span class="qx-btn-ic" {@attach icon("undo-2")}></span><span class="qx-btn-label">{tr("deleted.restore")}</span></button
              >
              <button class="qx-btn qx-purge-btn" {@attach tooltip(tr("deleted.deleteForever"))} onclick={() => purgeDeleted(ctx, r.entry)}
                ><span class="qx-btn-ic" {@attach icon("trash-2")}></span><span class="qx-btn-label">{tr("deleted.deleteForever")}</span></button
              >
              <!-- "Restore to list" is only in the menu, so it needs its button (see "Menu button for every context menu") -->
              <!-- svelte-ignore a11y_consider_explicit_label -->
              <button class="qx-btn qx-deleted-more" {@attach tooltip(tr("view.moreOptions"))} onclick={(ev) => openDeletedMenu(ctx, r.entry, ev)}
                ><span class="qx-btn-ic" {@attach icon("ellipsis")}></span></button
              >
            </div>
          </div>
        {/each}
      </div>
    {/each}
  {/if}
</div>

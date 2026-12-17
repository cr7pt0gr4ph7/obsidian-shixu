// Filter bar below the header: quick filters, and removable pills for the active tag and search query
import { tr } from "../../i18n";
import { QUICK_FILTERS, QuickFilter } from "../filters";
import type { ShixuViewContext } from "../context.svelte";

/** Quick filter pills of the list boards, followed by pills for the most used tags */
export class FilterBar {
  static build(ctx: ShixuViewContext, el: HTMLElement) {
    const current: QuickFilter = ctx.quickFilter === "favorites" && ctx.section !== "list" ? "all" : ctx.quickFilter;
    for (const f of QUICK_FILTERS) {
      // The "Favorites" list filter only makes sense in the "All" view
      if (f.key === "favorites" && ctx.section !== "list") continue;
      const pill = el.createEl("button", {
        cls: "sx-filter-pill" + (current === f.key && !ctx.activeTag ? " is-active" : ""),
        text: f.label,
      });
      pill.addEventListener("click", () => {
        ctx.quickFilter = f.key;
        ctx.activeTag = null;
        ctx.render();
      });
    }

    const tags = ctx.store.allTags().slice(0, 8);
    if (tags.length) {
      el.createSpan("sx-filter-sep");
      for (const item of tags) {
        const pill = el.createEl("button", {
          cls: "sx-filter-pill sx-filter-tag" + (ctx.activeTag === item.tag ? " is-active" : ""),
          text: `#${item.tag}`,
        });
        pill.addEventListener("click", () => {
          ctx.activeTag = ctx.activeTag === item.tag ? null : item.tag;
          ctx.render();
        });
      }
    }
  }
}

/** Removable pills for the active tag and search query, shown on boards without their own filter bar */
export class ActiveFilterBanner {
  static build(ctx: ShixuViewContext, el: HTMLElement) {
    if (ctx.activeTag) {
      const p = el.createEl("button", { cls: "sx-filter-pill sx-filter-tag is-active", text: `#${ctx.activeTag} ×` });
      p.addEventListener("click", () => {
        ctx.activeTag = null;
        ctx.render();
      });
    }
    if (ctx.query) {
      const p = el.createEl("button", { cls: "sx-filter-pill is-active", text: tr("view.queryPill", { query: ctx.query }) });
      p.addEventListener("click", () => {
        ctx.query = "";
        ctx.render();
      });
    }
  }
}

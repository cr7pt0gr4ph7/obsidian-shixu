// Filter bar below the header: quick filters, and removable pills for the active tag and search query
import { tr } from "../../../i18n";
import { QUICK_FILTERS, QuickFilter } from "../filters";
import type { ShixuView } from "../../view";

export function buildFilterBar(view: ShixuView, el: HTMLElement) {
  const current: QuickFilter = view.quickFilter === "favorites" && view.section !== "list" ? "all" : view.quickFilter;
  for (const f of QUICK_FILTERS) {
    // The "Favorites" list filter only makes sense in the "All" view
    if (f.key === "favorites" && view.section !== "list") continue;
    const pill = el.createEl("button", {
      cls: "sx-filter-pill" + (current === f.key && !view.activeTag ? " is-active" : ""),
      text: f.label,
    });
    pill.addEventListener("click", () => {
      view.quickFilter = f.key;
      view.activeTag = null;
      view.render();
    });
  }

  const tags = view.store.allTags().slice(0, 8);
  if (tags.length) {
    el.createSpan("sx-filter-sep");
    for (const item of tags) {
      const pill = el.createEl("button", {
        cls: "sx-filter-pill sx-filter-tag" + (view.activeTag === item.tag ? " is-active" : ""),
        text: `#${item.tag}`,
      });
      pill.addEventListener("click", () => {
        view.activeTag = view.activeTag === item.tag ? null : item.tag;
        view.render();
      });
    }
  }
}

export function buildActiveFilterBanner(view: ShixuView, el: HTMLElement) {
  if (view.activeTag) {
    const p = el.createEl("button", { cls: "sx-filter-pill sx-filter-tag is-active", text: `#${view.activeTag} ×` });
    p.addEventListener("click", () => {
      view.activeTag = null;
      view.render();
    });
  }
  if (view.query) {
    const p = el.createEl("button", { cls: "sx-filter-pill is-active", text: tr("view.queryPill", { query: view.query }) });
    p.addEventListener("click", () => {
      view.query = "";
      view.render();
    });
  }
}

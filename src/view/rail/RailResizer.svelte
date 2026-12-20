<script lang="ts">
  import { tooltip } from "../attach";
  // Drag the sidebar's right border to resize; width is saved to settings, double-click restores the default
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { clampRailWidth, RAIL_DEFAULT_WIDTH } from "./rail";

  // @tg: implements:: [[openspec:sidebar#Resizable sidebar]]
  let { ctx }: { ctx: ShixuViewContext } = $props();
  let dragging = $state(false);

  const apply = (w: number) => ctx.contentEl.style.setProperty("--sx-rail-width", `${w}px`);
  function commit(w: number) {
    const st = ctx.store.getSettings();
    if (st.railWidth === w) return;
    st.railWidth = w;
    void ctx.saveSettings();
  }

  function onpointerdown(ev: PointerEvent) {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const handle = ev.currentTarget as HTMLElement;
    const railEl = ctx.contentEl.querySelector<HTMLElement>(".sx-rail");
    const startX = ev.clientX;
    const startW = railEl?.getBoundingClientRect().width ?? RAIL_DEFAULT_WIDTH;
    let cur = clampRailWidth(startW);
    handle.setPointerCapture(ev.pointerId);
    dragging = true;
    ctx.contentEl.addClass("sx-rail-resizing");
    const onMove = (e: PointerEvent) => {
      cur = clampRailWidth(startW + (e.clientX - startX));
      apply(cur);
    };
    const onUp = (e: PointerEvent) => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
      if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
      dragging = false;
      ctx.contentEl.removeClass("sx-rail-resizing");
      commit(cur);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
  }

  function ondblclick() {
    apply(RAIL_DEFAULT_WIDTH);
    commit(RAIL_DEFAULT_WIDTH);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="sx-rail-resizer" class:is-dragging={dragging} {@attach tooltip(tr("view.resizeSidebar"), { placement: "right" })} {onpointerdown} {ondblclick}></div>

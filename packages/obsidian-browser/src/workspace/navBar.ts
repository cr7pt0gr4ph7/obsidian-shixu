// The bar at the bottom of the page on phones, where the thumb reaches. Obsidian's has the actions of its app; here the
// page says what is on it. It lies over the view, which keeps its lower end free for Obsidian's
import { setIcon } from "../icons";
import { texts } from "../texts";
import { element } from "../ui/element";

export interface NavBarItem {
  id: string;
  icon: string;
  title: string;
  onClick(): unknown;
}

// @tg: implements:: [[decisions#Bottom bar with four sections on web pages]]
export class NavBar {
  containerEl = element("mobile-navbar", null, "nav");
  private listEl = element("mobile-navbar-actions", this.containerEl);
  private active: string | null = null;

  setItems(items: NavBarItem[]) {
    this.containerEl.setAttribute("aria-label", texts.navigation);
    this.listEl.replaceChildren(
      ...items.map(({ id, icon, title, onClick }) => {
        const el = element("mobile-navbar-action", null, "button");
        el.dataset.id = id;
        setIcon(el, icon);
        element("mobile-navbar-action-title", el, "span").textContent = title;
        el.addEventListener("click", () => void onClick());
        return el;
      })
    );
    this.setActive(this.active);
  }

  /** Marks the item of what the page shows, or none */
  setActive(id: string | null) {
    this.active = id;
    for (const el of this.listEl.querySelectorAll<HTMLElement>(".mobile-navbar-action")) {
      const isActive = el.dataset.id === id;
      el.classList.toggle("is-active", isActive);
      if (isActive) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    }
  }
}

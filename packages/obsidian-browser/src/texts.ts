// The few texts of the package's own, such as the title of the settings window. A page sets them in its language

export interface Texts {
  /** Title of the settings window */
  settings: string;
  /** Label of the button that closes a dialog */
  close: string;
  /** Label of the button that leads back from a note or a submenu */
  back: string;
  /** Name of the bar at the bottom of the page on phones */
  navigation: string;
  /** Shown by a picker that finds nothing */
  noResults: string;
}

export const texts: Texts = { settings: "Settings", close: "Close", back: "Back", navigation: "Navigation", noResults: "No results found." };

// The pages of the docs, in the order of the page list. Each is a Markdown file in docs/, at the address /docs/<file name>/.
// A page whose file doesn't exist yet is left out everywhere, and so is a group without pages: see index.ts

export interface DocPage {
  /** File name in docs/ */
  file: string;
  /** Backticks mark code */
  title: string;
  /** Shown on the start page and in the search, and the description for search engines */
  description: string;
}

export const PAGE_LIST: { title: string; pages: DocPage[] }[] = [
  {
    title: "Getting started",
    pages: [
      { file: "installation.md", title: "Installation", description: "Install from Obsidian's community plugins, with BRAT or by hand." },
      { file: "settings.md", title: "Settings", description: "Folders, the view that opens first, working hours and everything else you can change." },
      { file: "upgrade-from-shixu.md", title: "Upgrade from Shixu", description: "What moves over by itself, and what you change by hand." },
    ],
  },
  {
    title: "Using Quiet Tasks",
    pages: [
      { file: "views.md", title: "Views", description: "What My day, Schedule, Matrix, Goals and the other views are for." },
      { file: "quick-add.md", title: "Quick add", description: "The dates, times, repeats and tags you can type when you create a task." },
      { file: "dates-and-deadlines.md", title: "Dates and deadlines", description: "The day you plan to do it, the day it is due, and tasks that take several days." },
      { file: "fit-my-day.md", title: "Fit my day", description: "Let the schedule propose times for the tasks that have none." },
      { file: "what-now.md", title: "What now?", description: "One task to do next, and how it is picked." },
      { file: "streaks.md", title: "Streaks and rest days", description: "Daily goals, days off and a streak that allows a rest." },
      { file: "keyboard-shortcuts.md", title: "Keyboard shortcuts", description: "Every key and what it does." },
    ],
  },
  {
    title: "Reference",
    pages: [
      { file: "customization.md", title: "Customization", description: "Field names, statuses, folders and other parts of your files and the app that you can change." },
      { file: "file-format.md", title: "File format", description: "Every field and property in your Markdown files." },
      { file: "search-syntax.md", title: "Search syntax", description: "Phrases, exclusions and operators such as tag:#work." },
    ],
  },
  {
    title: "Extensions and API",
    pages: [
      { file: "external-apps.md", title: "Chrome, Thunderbird and GNOME", description: "Install and connect the extensions, and fix a connection that fails." },
      { file: "plugin-api.md", title: "Plugin API", description: "Add, find and change tasks from scripts and other plugins." },
      { file: "external-apps-api.md", title: "External apps API", description: "Write an app of your own that shows and completes tasks." },
      { file: "obsidian-links.md", title: "`obsidian://` links", description: "Open a view or add a task from a shortcut, a launcher or a bookmark." },
    ],
  },
];

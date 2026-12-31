// Every text of the page in English

export const en = {
  meta: {
    title: "Quiet Tasks: plan your day without leaving your notes",
    description: "A task manager and day planner for Obsidian. Day view, schedule, matrix and month calendar, while your tasks stay in plain Markdown files.",
  },
  skip: "Skip to content",
  nav: { label: "Main", views: "Views", extensions: "Extensions", demo: "Live demo", docs: "Docs", github: "GitHub" },
  install: { obsidian: "Install in Obsidian", manually: "Install manually", demo: "Try it in your browser" },
  hero: {
    title: "Plan your day without leaving your notes",
    text: "Quiet Tasks adds a day view, an hourly schedule, a priority matrix and a month calendar to Obsidian. Your tasks stay in plain Markdown files.",
    picture: "My day in Quiet Tasks: six open tasks for today and a progress bar at three of nine",
  },
  overview: {
    title: "Free and open source",
    text: "Quiet Tasks costs nothing and is under the MIT License. You can read, change and share all of its code.",
    link: "See the source on GitHub",
    points: [
      { icon: "file", title: "Plain Markdown", text: "Every task is a line in a note you own." },
      { icon: "day", title: "Plan any day", text: "See today, the week or the month, or sort tasks by what matters." },
      { icon: "repeat", title: "Repeats and subtasks", text: "Tasks can repeat, have steps, or run over several days." },
      { icon: "calendar", title: "Your calendars too", text: "Events from your calendar feeds appear next to your tasks." },
      { icon: "devices", title: "Computer and phone", text: "Drag and drop on a computer, and a layout of its own on phones." },
      { icon: "found", title: "Nothing gets lost", text: "Finished tasks stay in their list, so search still finds them." },
    ],
  },
  extensions: {
    label: "Feature showcase · Integrations",
    title: "Add tasks where they come up",
    text: "Three extensions connect to Obsidian on the same computer. If Obsidian is closed, new tasks wait until you open it.",
    apps: [
      { icon: "browser", link: "chrome", title: "Chrome", text: "Turn a web page or selected text into a task with a link back to it. Your tasks are in the side panel.", button: "Install in Chrome" },
      { icon: "mail", link: "thunderbird", title: "Thunderbird", text: "Turn a mail into a task that links back to it. Check off tasks from the toolbar.", button: "Install in Thunderbird" },
      { icon: "desktop", link: "gnome", title: "GNOME", text: "See the tasks of today in the top bar, complete them and add new ones.", button: "Install in GNOME" },
    ],
  },
  files: {
    label: "Feature showcase · Markdown storage",
    title: "Your tasks are just text.",
    text: "Every list is a Markdown file in your own vault, readable without the plugin. There is no database, no account and no cloud. Edit a list by hand and Quiet Tasks picks it up.",
    link: "Read about the file format",
    source: "Projects/Tasks/Work.md",
    result: "The same list in Quiet Tasks",
    /** Each detail names the fields it is made from by their position, so that they can light up together */
    rows: [
      {
        done: false,
        line: "Reply to Jonas",
        fields: ["📅 2026-12-30", "⏰ 11:30", "#email"],
        details: [
          { text: "Today", from: [0] },
          { text: "11:30", from: [1] },
          { text: "#email", from: [2] },
        ],
      },
      {
        done: false,
        line: "Water the plants",
        fields: ["🔁 every 3 days", "📅 2026-12-30"],
        details: [
          { text: "Every 3 days", from: [0] },
          { text: "Today", from: [1] },
        ],
      },
      {
        done: false,
        line: "Budget review",
        fields: ["🛫 2026-12-31", "📅 2027-01-02"],
        details: [{ text: "Dec 31 – Jan 2, 3 days", from: [0, 1] }],
      },
      { done: true, line: "Publish release notes", fields: [], details: [] },
    ],
    /** What a completed task has on top, in the file and in the list */
    completed: { field: "✅ 2026-12-30", detail: "Done today" },
  },
  views: {
    label: "Feature showcase · Views",
    title: "See the same tasks the way you need them",
    list: {
      title: "My day and my week",
      text: "Every day has its own card, which lists its tasks and adds up the time you have planned.",
      picture: "My week as a list: a card for today with six tasks, and the card for tomorrow below it",
    },
    board: {
      title: "Plan your schedule",
      text: "The board view shows your days side by side, with tasks on their hours. Drag a task to another day or hour to move it. In Schedule, Fit my day proposes times for tasks that have none.",
      picture: "My week as a board: seven days side by side, with tasks on their hours",
    },
    matrix: {
      title: "Matrix",
      text: "What is important, what is urgent. Drag a task to another quadrant to change it.",
      picture: "Matrix view with four quadrants of tasks",
    },
    month: { title: "Month", text: "Every finished task makes its day greener.", picture: "December calendar with days in shades of green" },
    more: [
      { title: "Waiting for", text: "What others owe you, by person, with the longest wait first." },
      { title: "Goals", text: "One note per goal, with its progress and the next tasks." },
    ],
  },
  quickAdd: {
    label: "Feature showcase · Quick add syntax",
    title: "Type it the way you would say it",
    text: "Dates, times, repeats and tags are picked out of your words when creating a task. This box runs the plugin's own parser, so it reads your text as the plugin would.",
    try: "Try one of these",
    input: "New task",
    language: "Language of the text",
    task: "In Quiet Tasks",
    file: "In your file",
    emoji: "Use emoji shorthands",
    /** What the demo shows under the task. `{}` stands for the value */
    chips: { untitled: "Your task", deadline: "Due {}", repeat: "Repeats {}", important: "Important", urgent: "Urgent", both: "Important and urgent", estimate: "Takes {}", waiting: "Waiting for {}", blocked: "Blocked by {}", link: "Link: {}" },
  },
  whatNow: {
    label: "Feature showcase · What now?",
    title: "One thing at a time",
    text: "Too many rows to choose from? What now? shows one task to do next and says why it was picked. Not now sets it aside until tomorrow, and nothing about the task changes.",
    picture: "What now shows one task, Draft the workshop outline, with the buttons Done, Not now, Later today and Open",
    points: [
      { title: "Only what fits", text: "Fifteen minutes, an hour or an afternoon: say how much time you have, and longer tasks stay out of the way." },
      { title: "Right for where you are", text: "At home, or at your desk? Choose a context, and only tasks you can do there come up." },
      { title: "Stay with it", text: "Start the focus timer on the task in front of you, and leave the rest for later." },
    ],
  },
  start: {
    label: "Getting started · Installation instructions",
    title: "Start with the vault you have",
    // Backticks mark file names
    obsidian: ["Open the plugin page in Obsidian with the button below.", "Choose Install, then Enable.", "Open Quiet Tasks and add your first task."],
    manually: [
      "Download `main.js`, `manifest.json` and `styles.css` from the latest release on GitHub.",
      "Copy them into `.obsidian/plugins/quiet-tasks/` in your vault.",
      "Reload Obsidian and enable Quiet Tasks under Settings, Community plugins.",
    ],
    releases: "Latest release on GitHub",
    demo: "Not sure yet? Try Quiet Tasks in your browser with an example vault, without installing anything.",
    demoLink: "Open the demo",
  },
  // Shown after a few clicks on the pictures of the app
  nudge: {
    title: "This is only a picture",
    text: "In the live demo you can click, drag and check off everything. It runs in your browser.",
    open: "Open the live demo",
    close: "Close",
  },
  demo: {
    title: "Try Quiet Tasks in your browser",
    description: "The real Quiet Tasks with an example vault, right in your browser. Plan a day, drag tasks and check them off, without installing anything.",
    label: "About this demo",
    back: "Back to the website",
    name: "Demo",
    app: {
      notes: {
        kept: "Changes are kept in this browser.",
        memory: "Changes are gone after a reload.",
        unreadable: "Changes are gone after a reload.",
        failing: "Your latest changes are not saved.",
      },
      notices: {
        unreadable: "Your saved changes can't be opened, so this is a fresh example. They are still in this browser until you reset the demo.",
        failing: "Your browser can't save your latest changes, perhaps because its storage is full. The demo keeps working, but they are gone after a reload. Export your tasks to keep them.",
      },
      exportFailed: "The export did not work. Check your connection and try again.",
    },
    export: { button: "Export", label: "Export the tasks as a ZIP file" },
    reset: {
      button: "Reset",
      title: "Reset the demo?",
      text: "This deletes all your changes to the demo in this browser and starts again with a fresh example.",
      exportHint: "To keep your tasks, cancel and choose Export first.",
      cancel: "Cancel",
      confirm: "Delete changes",
    },
    outdated: { title: "Changed in another tab", text: "The demo was changed or reset in another tab. Continue here with its latest state.", button: "Load latest state" },
    install: "Install",
    loading: "Loading the demo…",
    failed: { title: "The demo could not start", text: "Check your connection and reload the page. The demo needs a current version of Chrome, Edge, Firefox or Safari.", button: "Reload", saved: "If that doesn't help, your saved changes may be the cause. Resetting the demo deletes them." },
    noScript: { title: "The demo needs JavaScript", text: "Allow scripts for this page in your browser, then reload it." },
  },
  footer: { label: "More", docs: "Docs", source: "Source on GitHub", fileFormat: "File format", searchSyntax: "Search syntax", issues: "Report a problem", license: "MIT License" },
  // The titles and descriptions of the pages are in src/docs/pages.ts
  docs: {
    title: "Quiet Tasks Help",
    intro: "Set up Quiet Tasks, plan your day with it, and look up how your tasks are written to your files.",
    label: "Docs",
    pages: "Docs pages",
    allPages: "All pages",
    breadcrumb: "Breadcrumb",
    contents: "On this page",
    edit: "Edit this page on GitHub",
    steps: "Previous and next page",
    previous: "Previous",
    next: "Next",
    /** `{}` stands for the title of the page */
    search: { label: "Search the docs", section: "Section of {}", empty: "No page matches. Try a shorter word." },
    /** The boxes to try quick add in. `{}` stands for the title */
    demo: {
      label: "Try quick add",
      examples: "Click an example, or type your own",
      input: "New task",
      title: "Title",
      before: "Title before: {}",
      file: "In your file",
      keep: "Keep these words in the title",
      use: "Turn this on again",
    },
    help: { title: "Can't find it here?", text: "Tell us on GitHub what is missing or wrong.", button: "Open an issue" },
  },
  notFound: { title: "This page does not exist", text: "The link may be old, or the address has a typo.", link: "Go to the start page" },
} as const;

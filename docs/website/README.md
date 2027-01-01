# Website

The source of [quiet-tasks.md](https://quiet-tasks.md), built with [Astro](https://astro.build) as plain HTML: the landing page, and
the docs, which are made from the Markdown files in [`docs/`](..). Small scripts run on them: on the landing page the box "Type it the
way you would say it", which uses the plugin's own parser from `packages/shared/task-parser`, and the tasks next to their file, which can be
checked off; in the docs the search, which needs no server, the tabs, and the boxes to try quick add in. The demo at `/demo/` is the
plugin itself, see [Demo](#demo).

```bash
pnpm install
pnpm -C docs/website dev      # http://localhost:4321, updates as you edit
pnpm -C docs/website build    # checks the types and writes docs/website/dist
pnpm -C docs/website test     # opens the demo from docs/website/dist in Chrome or Chromium
```

## Where things are

| To change | Edit |
| --- | --- |
| A text | `src/i18n/en.ts` |
| A link, such as a store page | `src/links.ts` |
| The logo, also as favicon and in the preview picture for links | `src/logo.ts` |
| A color or a font | `src/styles/global.css` |
| A page of the docs | its Markdown file in `docs/` |
| The list of docs pages, with their titles and descriptions | `src/docs/pages.ts` |
| How the docs look | `src/layouts/DocsPage.astro`, `src/components/docs` and `src/styles/docs.css` |
| How Markdown becomes a page | `src/docs/render.ts`, and `src/docs/app.ts` for the boxes to try out |
| A section of the landing page | its component in `src/components`; `LandingPage.astro` has the order |
| A view of the app | see [Screens](#screens) |
| The bar above the demo | `src/pages/demo/index.astro` |
| The start page and dialogs of the web app | `src/pages/app/index.astro` |
| The view in the preview picture for links | `src/assets/my-day.png` |

**Another language:** add a file like `src/i18n/en.ts`, name it in `src/i18n/index.ts` and in `locales` of `astro.config.mjs`, and
add a page such as `src/pages/de/index.astro` that shows `<LandingPage lang="de" />`. English keeps its address. The docs are in English only.

## Docs pages

`src/docs/pages.ts` lists the pages in their order. The page of `docs/<name>.md` is at `/docs/<name>/`. A page in the list whose file
doesn't exist yet is left out everywhere, and so is a group without pages: both appear once the file is there. A file that isn't in
the list gets no page.

Write the files so that they read well on GitHub too:

- **Start:** one `#` title, then a paragraph that introduces the page. The site shows the title from the list instead.
- **Links:** link to other files relatively, such as `file-format.md#goal-files`. On the site this leads to the page; a link to a file
  that isn't a page leads to GitHub. Headings have the same anchors as on GitHub.
- **Images:** put them in `docs/images/` and use them as `![What it shows](images/name.png)`. For a smaller one, write
  `<img src="images/name.png" alt="What it shows" width="300">`.
- **Box:** a quote that starts with a bold title, `> **Title** text`.
- **Button:** a paragraph that is only a bold link, `**[Text](address)**`. The first on a page is filled, the others are outlined.
- **Two paragraphs in a table cell:** write `<br><br>` between them.
- **Code in a table cell:** `<pre>`, with `<br>` between its lines, and `<br><br>` before and after it. A `→` stands for a tab and `·` for a space.
- **Colors in code:** code blocks with the language `ts` or `js` are colored by `src/docs/highlight.ts`.
- **Caption of a code block:** a title after the language, such as `` ```md title="Work.md" ``.
- **Tabs:** headings with their text between `<!-- tabs: Label -->` and `<!-- /tabs -->`. The label is for screen readers. A note in
  brackets at the end of a heading, as in `## Install (Recommended)`, becomes a chip.
- **Box to try quick add in:** a code block with the language `app`, in YAML. It runs the plugin's own parser:

  ````md
  ```app
  part: quick-add
  text: "Call Anna tomorrow"
  examples:
    - "Water the plants in 3 days"
  ```
  ````

  | Key | Meaning |
  | --- | --- |
  | `text` | What the box starts with |
  | `examples` | More texts to click |
  | `keep` | Parts that are switched off at first, so that their words stay in the title, such as `[due]` |
  | `languages` | What is read: `en` (used if you leave it out), `de` and `zh` |
  | `title` | The title before, to show how an edited title is read |

In the list of pages, backticks mark code in a title.

A link to a file or heading that doesn't exist, a missing image and a mistake in an `app` block make the build fail with a list of what is wrong. A page from
the list that isn't written yet is no error: the link leads to GitHub until the file is there.

## Screens

The views of the app on the page are HTML and CSS, not pictures: they stay sharp at every size and react to the pointer. They
come from the plugin itself. This command opens the example vault with the plugin's own components, takes the HTML they render
and the rules of the plugin's stylesheet that apply to it, and writes both to `src/screens`:

```bash
pnpm website:screens
```

Run it after a change to the plugin's look or to the example vault, and commit what it writes. Don't edit `*.html` and `plugin.css`
there by hand. What you do edit:

- **What a view shows:** `packages/plugin/test/website/render.ts` has the commands that open it and the parts left out.
- **Its size and crop:** `src/screens/index.ts`.
- **What Obsidian adds to the look**, such as the color of a border or a plain button: `src/screens/base.css`.

`src/components/Screen.astro` scales a view to the width it gets. For screen readers it is one picture with a description from
`src/i18n/en.ts`. Whoever clicks on the views three times is offered the demo, see `src/components/DemoNudge.astro`.

## Demo

At `/demo/` visitors use the plugin itself on a copy of the example vault. On the
first visit its dates are moved so that Wednesday, 30 December 2026 is today. Building the site also builds the demo, from
`packages/plugin/dev/demo.ts`; `astro dev` does the same and builds it again after a change to the plugin.

- **What it leaves out:** `demo.ts` names the host features it has. Without the rest there are no settings for files, backups, calendar
  feeds and other apps, and no system notifications.
- **What it keeps:** the files, the settings and the layout, in one entry of the browser's `localStorage`. After a change to the format
  in `packages/plugin/dev/demoState.ts`, give the entry a new number. If the browser blocks its storage, a reload brings the original back.
- **Export:** the ZIP file has the notes without `.obsidian`. The code for it is a separate file that is loaded on the first export.
- **Other servers:** a content security policy in the page keeps the demo from contacting any.
- **Check:** `pnpm -C docs/website test` runs after a build, also in the Website workflow. With `BROWSER=firefox` or `BROWSER=webkit` it uses
  that browser, if Playwright has it installed; the workflow does this for pull requests.

A change to the plugin reaches the demo as soon as it is in `v2`, before it is in a release.

## Web app

`/app/` opens an Obsidian vault from the visitor's computer, in desktop Chromium browsers. It is a preview: no page links to it, and it is
left out of the sitemap and of search engines (`hidden` at the page's `<Head>`, and the filter in `astro.config.mjs`). It is built like
the demo, from `packages/plugin/dev/vaultApp.ts`. Merging into `v2` publishes it.

`test/app.test.ts` tries it on a copy of the example vault in the browser's own storage. On a real folder with 10,000 notes, which it
makes and deletes itself, on Linux with `xvfb` and `xdotool`:

```bash
cd docs/website && LC_ALL=C.UTF-8 xvfb-run -a -s "-screen 0 1280x900x24" node test/browser/realVault.mjs
```

## Example vault

`example-vault/` is the vault behind the screens and the demo. Its tasks and people are made up, and its dates are set around Wednesday,
30 December 2026, 15:10, so on another day most tasks are overdue. To open it, build the plugin, copy `main.js`, `manifest.json`
and `styles.css` from `packages/plugin` into `example-vault/.obsidian/plugins/quiet-tasks/`, and open the folder in Obsidian.
Obsidian and the plugin write to the vault while it is open: discard changes you don't want to keep.

## Publishing

The [Website workflow](../../.github/workflows/website.yml) builds the site for every pull request that touches it or the docs, and
publishes it when the change reaches `v2`. As the demo is made of the plugin, changes to the plugin and its packages count, too. This needs, once:

1. In the repository's settings under **Pages**, set the source to **GitHub Actions** and the custom domain to `quiet-tasks.md`.
2. At the domain's DNS provider, point `quiet-tasks.md` to GitHub Pages, as described in
   [GitHub's guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#configuring-an-apex-domain).
3. Back under **Pages**, turn on **Enforce HTTPS** once GitHub has checked the domain.

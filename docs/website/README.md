# Website

The source of [quiet-tasks.md](https://quiet-tasks.md): one page, built with [Astro](https://astro.build) as plain HTML. Two
small scripts run on it: the box "Type it the way you would say it", which uses the plugin's own parser from `packages/task-parser`,
and the tasks next to their file, which can be checked off.

```bash
pnpm install
pnpm -C docs/website dev      # http://localhost:4321, updates as you edit
pnpm -C docs/website build    # checks the types and writes docs/website/dist
```

## Where things are

| To change | Edit |
| --- | --- |
| A text | `src/i18n/en.ts` |
| A link, such as a store page | `src/links.ts` |
| The logo, also as favicon and in the preview picture for links | `src/logo.ts` |
| A color or a font | `src/styles/global.css` |
| A section of the page | its component in `src/components`; `LandingPage.astro` has the order |
| A view of the app | see [Screens](#screens) |
| The view in the preview picture for links | `src/assets/my-day.png` |

**Another language:** add a file like `src/i18n/en.ts`, name it in `src/i18n/index.ts` and in `locales` of `astro.config.mjs`, and
add a page such as `src/pages/de/index.astro` that shows `<LandingPage lang="de" />`. English keeps its address.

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
`src/i18n/en.ts`.

## Example vault

`example-vault/` is the vault behind the screens. Its tasks and people are made up, and its dates are set around Wednesday,
30 December 2026, 15:10, so on another day most tasks are overdue. To open it, build the plugin, copy `main.js`, `manifest.json`
and `styles.css` from `packages/plugin` into `example-vault/.obsidian/plugins/quiet-tasks/`, and open the folder in Obsidian.
Obsidian and the plugin write to the vault while it is open: discard changes you don't want to keep.

## Publishing

The [Website workflow](../../.github/workflows/website.yml) builds the site for every pull request that touches it, and publishes
it when the change reaches `v2`. This needs, once:

1. In the repository's settings under **Pages**, set the source to **GitHub Actions** and the custom domain to `quiet-tasks.md`.
2. At the domain's DNS provider, point `quiet-tasks.md` to GitHub Pages, as described in
   [GitHub's guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#configuring-an-apex-domain).
3. Back under **Pages**, turn on **Enforce HTTPS** once GitHub has checked the domain.

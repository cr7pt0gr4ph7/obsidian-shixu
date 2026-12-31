import { addressOf, contentOf, PAGES, plainTitle } from "./index";

export interface SearchEntry {
  name: string;
  /** The description of a page, or the page a section is on */
  about: string;
  href: string;
  section?: true;
}

/** What the search finds: the pages, then their sections */
export function searchIndex(sectionOf: string): SearchEntry[] {
  return [
    ...PAGES.map((page) => ({ name: plainTitle(page), about: page.description, href: addressOf(page) })),
    ...PAGES.flatMap((page) =>
      contentOf(page.file)
        .headings.filter(({ depth }) => depth === 2 || depth === 3)
        .map(({ text, id }) => ({ name: text, about: sectionOf.replace("{}", plainTitle(page)), href: `${addressOf(page)}#${id}`, section: true as const })),
    ),
  ];
}

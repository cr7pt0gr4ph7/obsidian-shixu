import { describe, expect, it } from "vitest";
import { MAX_NOTE, MAX_TITLE, mailLink, taskFromMail, type Mail } from "#thunderbird/mail";

const mail = (more: Partial<Mail> = {}): Mail => ({ subject: "Contract", headerMessageId: "html.1@example.com", external: false, ...more });
const create = (selection: string, more?: Partial<Mail>) => taskFromMail(mail(more), selection, "Mail without subject");

describe("title and note", () => {
  // @tg: verifies:: [[openspec:thunderbird-extension#Title and note#One line selected]]
  it("takes one selected line as the title", () => {
    expect(create("\n\n  Send the   contract \n")).toMatchObject({ title: "Send the contract", note: "" });
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Title and note#Several lines selected]]
  it("puts several selected lines into the note", () => {
    expect(create("Please prepare the agenda.\r\n\r\n  Three points.\u00a0\n")).toMatchObject({ title: "Please prepare the agenda.", note: "Please prepare the agenda.\n\n  Three points." });
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Title and note#Long line selected]]
  it("cuts a long line at a word and keeps all of it in the note", () => {
    const line = "word ".repeat(40).trim();
    const { title, note } = create(line);
    expect([...title].length).toBeLessThanOrEqual(MAX_TITLE);
    expect(title).toMatch(/ word…$/);
    expect(note).toBe(line);
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Title and note#Nothing selected]]
  it("uses the subject when nothing is selected", () => {
    expect(create("")).toMatchObject({ title: "Contract", note: "" });
    expect(create(" \n\u200b\n")).toMatchObject({ title: "Contract", note: "" });
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Title and note#No subject]]
  it("names a mail without subject", () => {
    expect(create("", { subject: " " })).toMatchObject({ title: "Mail without subject", link: { title: "Mail without subject" } });
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Title and note#Markup and hidden characters]]
  it("keeps markup as text and drops hidden characters", () => {
    expect(create("<img src=x onerror=alert(1)> \u202ecod\u200be\u0007").title).toBe("<img src=x onerror=alert(1)> code");
  });

  it("keeps emoji that are joined or longer than one code unit", () => {
    expect(create("👩‍💻 Call").title).toBe("👩‍💻 Call");
    expect(create("😀".repeat(200)).title).toBe("😀".repeat(MAX_TITLE - 1) + "…");
  });

  it("limits the note", () => {
    expect([...create("a\n" + "b".repeat(MAX_NOTE * 2)).note]).toHaveLength(MAX_NOTE);
  });
});

describe("link back to the mail", () => {
  // @tg: verifies:: [[openspec:thunderbird-extension#Link back to the mail#Ordinary mail]]
  it("is a mid: link with the subject as its text", () => {
    expect(create("Selected").link).toEqual({ url: "mid:html.1@example.com", title: "Contract" });
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Link back to the mail#Unusual message id]]
  it("escapes only what can't stand in a link", () => {
    expect(mailLink(mail({ headerMessageId: "odd/3+x=y%25z&a#b@example.com" }))).toBe("mid:odd/3+x=y%25z&a#b@example.com");
    expect(mailLink(mail({ headerMessageId: "a (b)[c]<é>@example.com" }))).toBe("mid:a%20%28b%29%5Bc%5D%3C%C3%A9%3E@example.com");
  });

  // @tg: verifies:: [[openspec:thunderbird-extension#Link back to the mail#Mail that can't be found again]]
  it("is left out when Thunderbird could not find the mail", () => {
    expect(mailLink(mail({ headerMessageId: "" }))).toBeNull();
    expect(mailLink(mail({ headerMessageId: "md5:abc" }))).toBeNull();
    expect(mailLink(mail({ headerMessageId: "\ud800@example.com" }))).toBeNull();
    expect(create("", { external: true }).link).toBeNull();
  });
});

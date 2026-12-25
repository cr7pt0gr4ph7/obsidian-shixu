// @vitest-environment jsdom
import type { MockOptions, MockServer } from "@quiet-tasks/app-client/mock";
import type { Connection } from "@quiet-tasks/app-client";
import { afterEach, expect, it, vi } from "vitest";
import { CONNECTION_KEY } from "@quiet-tasks/webextension-client/connection";
import { SettingsPage } from "#thunderbird/settingsPage";
import { ICON_KEY } from "#thunderbird/toolbarIcon";
import { stubBrowser } from "./browser-stub";
import { connectTo, startMock } from "./mock-obsidian";

const text = () => document.body.textContent;
const button = (label: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === label)!;
let mock: MockServer;
let browser: ReturnType<typeof stubBrowser>;
let stop: (() => void) | undefined;

async function open({ connected = false, connectNow = false, ...options }: MockOptions & { connected?: boolean; connectNow?: boolean } = {}) {
  mock = await startMock(options);
  browser = stubBrowser();
  if (connected) browser.data[CONNECTION_KEY] = await connectTo(mock);
  document.body.replaceChildren();
  stop = await new SettingsPage(document.body, { ports: [mock.port] }).start(connectNow);
}

afterEach(async () => {
  stop?.();
  await mock.stop();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#Connect to a vault]]
it("shows the code that Obsidian shows and connects once it is allowed", async () => {
  await open({ autoApproveMs: undefined });
  expect(text()).toContain("Turn on “Allow external apps”");
  button("Connect").click();
  await vi.waitFor(() => expect(mock.question).not.toBeNull());
  expect(mock.question!.name).toBe("Thunderbird");
  expect(document.querySelector(".code")!.textContent!.replace(" ", "")).toBe(mock.question!.code);

  mock.approvePairing();
  await vi.waitFor(() => expect(text()).toContain("Connected to the vault “Mock vault”."), 3000);
  expect((browser.data[CONNECTION_KEY] as Connection).vault).toEqual(mock.vault);
  await vi.waitFor(() => expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "flush" }));
});

it("begins at once when it was opened to connect", async () => {
  await open({ connectNow: true });
  await vi.waitFor(() => expect(button("Disconnect")).toBeDefined(), 3000);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#Connecting fails]]
it("says why connecting failed", async () => {
  await open({ autoApproveMs: undefined, pairingTimeoutMs: 300 });
  const alert = () => document.querySelector("[role=alert]")?.textContent;
  button("Connect").click();
  await vi.waitFor(() => expect(alert()).toContain("Nobody answered in Obsidian."), 3000);
  button("Connect").click();
  await vi.waitFor(() => expect(mock.question).not.toBeNull());
  expect(alert()).toBeUndefined();
  mock.denyPairing();
  await vi.waitFor(() => expect(alert()).toContain("The connection was refused in Obsidian."), 3000);
  button("Connect").click();
  await vi.waitFor(() => expect(alert()).toContain("Obsidian is busy"));
  await mock.stop();
  button("Connect").click();
  await vi.waitFor(() => expect(alert()).toContain("No open vault answers."));
  expect(browser.data[CONNECTION_KEY]).toBeUndefined();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#Cancel]]
it("withdraws the question", async () => {
  await open({ autoApproveMs: undefined });
  button("Connect").click();
  await vi.waitFor(() => expect(mock.question).not.toBeNull());
  button("Cancel").click();
  await vi.waitFor(() => expect(mock.question).toBeNull());
  await vi.waitFor(() => expect(button("Connect")).toBeDefined());
  expect(document.querySelector("[role=alert]")).toBeNull();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Disconnecting#Disconnect in the add-on]]
it("gives up its access when it is disconnected", async () => {
  await open({ connected: true });
  expect(mock.apps).toHaveLength(1);
  button("Disconnect").click();
  await vi.waitFor(() => expect(button("Connect")).toBeDefined());
  expect(mock.apps).toEqual([]);
  expect(browser.data[CONNECTION_KEY]).toBeUndefined();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Disconnecting#Disconnect while Obsidian is closed]]
it("says that Obsidian still knows the add-on if it could not be told", async () => {
  await open({ connected: true });
  await mock.stop();
  button("Disconnect").click();
  await vi.waitFor(() => expect(text()).toContain("Remove Thunderbird there too"));
  expect(button("Connect")).toBeDefined();
});

const icons = () => [...document.querySelectorAll<HTMLInputElement>("input[type=radio]")].map((r) => [r.parentElement!.textContent, r.checked]);

// @tg: verifies:: [[openspec:thunderbird-extension#Choice of the toolbar icon#Default icon]]
it("offers three icons, with the circle chosen", async () => {
  await open();
  expect(document.querySelector("h2")!.textContent).toBe("Settings");
  expect(icons()).toEqual([["Square", false], ["Circle", true], ["Calendar", false]]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Choice of the toolbar icon#Choose an icon]]
it("shows the chosen icon on both buttons and keeps it", async () => {
  await open();
  document.querySelector<HTMLInputElement>("input[value=calendar]")!.click();
  const calendar = { path: "/icons/toolbar-calendar.svg" };
  await vi.waitFor(() => expect(browser.action.setIcon).toHaveBeenLastCalledWith(calendar));
  expect(browser.messageDisplayAction.setIcon).toHaveBeenLastCalledWith(calendar);
  expect(browser.data[ICON_KEY]).toBe("calendar");

  const chosen = [["Square", false], ["Circle", false], ["Calendar", true]];
  button("Connect").click(); // draws the page again
  expect(icons()).toEqual(chosen);
  stop?.();
  document.body.replaceChildren();
  stop = await new SettingsPage(document.body, { ports: [mock.port] }).start();
  expect(icons()).toEqual(chosen);
});

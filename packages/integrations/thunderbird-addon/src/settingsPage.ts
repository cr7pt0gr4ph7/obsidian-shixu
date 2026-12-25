// The settings: connecting the add-on to a vault, disconnecting it and choosing the icon of its buttons. This is a tab of its own because the user goes to
// Obsidian to allow the add-on, and an attempt lives only as long as the page that began it.
import { pair, spacedCode, UnreachableError, type Connection, type DiscoveryOptions, type PairingAttempt, type PairingResult } from "@quiet-tasks/app-client";
import { lostAccess, savedConnection } from "./client";
import { button, draw, el, t, type MessageKey } from "./dom";
import type { QueueRequest } from "./queue";
import { chooseIcon, chosenIcon, iconNames, ICONS, type IconName } from "./toolbarIcon";

const FAILED: Record<Exclude<PairingResult["state"], "approved" | "cancelled">, MessageKey> = {
  denied: "pairingDenied",
  expired: "pairingExpired",
  busy: "pairingBusy",
  unreachable: "pairingUnreachable",
};

export class SettingsPage {
  private readonly saved = savedConnection();
  private connection: Connection | null = null;
  private reachable: boolean | null = null;
  private attempt: PairingAttempt | null = null;
  /** What came of the last thing the user did */
  private message: MessageKey | null = null;
  private icon: IconName = "circle";

  constructor(
    private readonly root: HTMLElement,
    private readonly discovery: DiscoveryOptions = {}
  ) {}

  /** Returns a function that stops following changes */
  async start(connectNow = false): Promise<() => void> {
    this.icon = await chosenIcon();
    const stop = this.saved.watch(() => void this.load());
    await this.load();
    if (connectNow && !this.connection) void this.connect();
    return () => {
      stop();
      this.attempt?.cancel();
    };
  }

  private async load(): Promise<void> {
    const connection = await this.saved.read();
    const known = connection && this.connection?.appId === connection.appId;
    this.connection = connection;
    if (!known) this.reachable = null;
    this.render();
    if (connection && !known) await this.check(connection);
  }

  /** Ask for the vault's name, which may have changed, and see whether Obsidian answers */
  private async check(connection: Connection): Promise<void> {
    try {
      await this.saved.client(connection).info();
      this.reachable = true;
    } catch (e) {
      if (lostAccess(e)) return this.saved.forget(connection);
      this.reachable = false;
    }
    this.render();
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks]]
  private async connect(): Promise<void> {
    const attempt = pair({ ...this.discovery, name: "Thunderbird", kind: "thunderbird" });
    this.attempt = attempt;
    this.message = null;
    this.render();
    const result = await attempt.result;
    this.attempt = null;
    if (result.state === "approved") {
      await this.saved.save(result.connection);
      await browser.runtime.sendMessage({ type: "flush" } satisfies QueueRequest);
    } else if (result.state !== "cancelled") this.message = FAILED[result.state];
    this.render();
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Disconnecting]]
  private async disconnect(connection: Connection): Promise<void> {
    this.message = null;
    try {
      await this.saved.client(connection).disconnect();
    } catch (e) {
      // The token stays valid in Obsidian, though the add-on forgets it
      if (e instanceof UnreachableError) this.message = "disconnectedHere";
    }
    await this.saved.forget(connection);
  }

  private render(): void {
    const { connection, attempt, message } = this;
    draw(
      this.root,
      el("h1", {}, t("extensionName")),
      message && el("p", { className: "notice error", role: "alert" }, t(message)),
      attempt ? this.pairing(attempt) : connection ? this.connected(connection) : this.notConnected(),
      el("section", { className: "settings" }, el("h2", {}, t("settings")), this.icons())
    );
  }

  private icons(): HTMLElement {
    const choice = (name: IconName) => {
      const radio = el("input", { type: "radio", name: "icon", value: name, checked: name === this.icon });
      radio.dataset.key = `icon-${name}`;
      radio.addEventListener("change", () => {
        this.icon = name;
        void chooseIcon(name);
      });
      return el("label", {}, radio, el("img", { src: ICONS[name].path, alt: "" }), t(ICONS[name].label));
    };
    return el("fieldset", {}, el("legend", {}, t("icon")), ...iconNames.map(choice));
  }

  private notConnected(): HTMLElement {
    return el(
      "section",
      {},
      el("p", {}, t("notConnected")),
      el("ol", {}, el("li", {}, t("stepOpen")), el("li", {}, t("stepAllow")), el("li", {}, t("stepConnect"))),
      button("connect", t("connect"), () => this.connect(), { className: "primary" })
    );
  }

  private pairing(attempt: PairingAttempt): HTMLElement {
    return el("section", { role: "status" }, el("p", {}, t("compareCode")), el("p", { className: "code" }, spacedCode(attempt.code)), el("p", { className: "hint" }, t("compareVaults")), button("cancel", t("cancel"), () => attempt.cancel()));
  }

  private connected(connection: Connection): HTMLElement {
    return el(
      "section",
      {},
      el("p", {}, t("connectedTo", connection.vault.name)),
      this.reachable === false && el("p", { className: "hint" }, t("notRunningHint", connection.vault.name)),
      button("disconnect", t("disconnect"), () => this.disconnect(connection))
    );
  }
}

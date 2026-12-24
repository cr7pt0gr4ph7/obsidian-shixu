// The settings: connecting the add-on to a vault and disconnecting it. This is a tab of its own because the user goes to
// Obsidian to allow the add-on, and an attempt lives only as long as the page that began it.
import { pair, UnreachableError, type Connection, type DiscoveryOptions, type PairingAttempt, type PairingResult } from "@quiet-tasks/app-client";
import { CONNECTION_KEY, createClient, forgetConnection, loadConnection, lostAccess, saveConnection } from "./client";
import { button, draw, el, t, type MessageKey } from "./dom";
import type { QueueRequest } from "./queue";

const FAILED: Record<Exclude<PairingResult["state"], "approved" | "cancelled">, MessageKey> = {
  denied: "pairingDenied",
  expired: "pairingExpired",
  busy: "pairingBusy",
  unreachable: "pairingUnreachable",
};

export class SettingsPage {
  private connection: Connection | null = null;
  private reachable: boolean | null = null;
  private attempt: PairingAttempt | null = null;
  /** What came of the last thing the user did */
  private message: MessageKey | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly discovery: DiscoveryOptions = {}
  ) {}

  /** Returns a function that stops following changes */
  async start(connectNow = false): Promise<() => void> {
    const onStorage = (changes: Record<string, unknown>) => void (CONNECTION_KEY in changes && this.load());
    browser.storage.local.onChanged.addListener(onStorage);
    await this.load();
    if (connectNow && !this.connection) void this.connect();
    return () => {
      browser.storage.local.onChanged.removeListener(onStorage);
      this.attempt?.cancel();
    };
  }

  private async load(): Promise<void> {
    const connection = await loadConnection();
    const known = connection && this.connection?.appId === connection.appId;
    this.connection = connection;
    if (!known) this.reachable = null;
    this.render();
    if (connection && !known) await this.check(connection);
  }

  /** Ask for the vault's name, which may have changed, and see whether Obsidian answers */
  private async check(connection: Connection): Promise<void> {
    try {
      await createClient(connection).info();
      this.reachable = true;
    } catch (e) {
      if (lostAccess(e)) return forgetConnection(connection);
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
      await saveConnection(result.connection);
      await browser.runtime.sendMessage({ type: "flush" } satisfies QueueRequest);
    } else if (result.state !== "cancelled") this.message = FAILED[result.state];
    this.render();
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Disconnecting]]
  private async disconnect(connection: Connection): Promise<void> {
    this.message = null;
    try {
      await createClient(connection).disconnect();
    } catch (e) {
      // The token stays valid in Obsidian, though the add-on forgets it
      if (e instanceof UnreachableError) this.message = "disconnectedHere";
    }
    await forgetConnection(connection);
  }

  private render(): void {
    const { connection, attempt, message } = this;
    draw(
      this.root,
      el("h1", {}, t("extensionName")),
      message && el("p", { className: "notice error", role: "alert" }, t(message)),
      attempt ? this.pairing(attempt) : connection ? this.connected(connection) : this.notConnected()
    );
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
    const code = attempt.code.replace(/^(\d{3})(\d{3})$/, "$1 $2"); // as Obsidian writes it
    return el("section", { role: "status" }, el("p", {}, t("compareCode")), el("p", { className: "code" }, code), el("p", { className: "hint" }, t("compareVaults")), button("cancel", t("cancel"), () => attempt.cancel()));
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

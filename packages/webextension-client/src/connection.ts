import { QuietTasksClient, type ClientOptions, type Connection } from "@quiet-tasks/app-client";
import type { Storage } from "#webextension-client/storage";

export const CONNECTION_KEY = "connection";

/**
 * The connection to a vault in the extension's local storage, which all pages of the extension share. The user can
 * disconnect or pair again in one page while another still works with the old connection, so whatever a page learns late
 * only counts if its connection is still the saved one.
 */
// @tg: implements:: [[decisions#One package for what the browser extensions share]]
export class SavedConnection {
  constructor(
    private readonly storage: Storage,
    private readonly options: Omit<ClientOptions, "onConnectionChange"> = {}
  ) {}

  /** null if the extension is not connected */
  async read(): Promise<Connection | null> {
    return (await this.storage.get<Connection>(CONNECTION_KEY)) ?? null;
  }

  save(c: Connection): Promise<void> {
    return this.storage.set(CONNECTION_KEY, c);
  }

  /** Forget this connection, but not one that has replaced it in the meantime */
  async forget(c: Connection): Promise<void> {
    if (await this.isSaved(c)) await this.storage.remove(CONNECTION_KEY);
  }

  /** A client that saves the connection again when the server has another port or the vault another name */
  client(c: Connection): QuietTasksClient {
    return new QuietTasksClient(c, {
      ...this.options,
      onConnectionChange: (changed) => void this.isSaved(changed).then((saved) => (saved ? this.save(changed) : undefined)),
    });
  }

  /** Calls back after the connection was saved, changed or forgotten in any page */
  watch(callback: () => void): () => void {
    return this.storage.watch(CONNECTION_KEY, callback);
  }

  /** Every pairing gives a token of its own */
  private async isSaved({ token }: Connection): Promise<boolean> {
    return (await this.read())?.token === token;
  }
}

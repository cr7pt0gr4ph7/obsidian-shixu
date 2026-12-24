// Connecting an app: it asks with a name and a code, the user answers in a dialog that shows both, and the app fetches the
// answer with its token.
import { PAIRING_TIMEOUT_MS, type PairingApproved, type PairingRequest, type PairingStarted, type PairingState } from "@quiet-tasks/app-client";
import { Refusal } from "@quiet-tasks/app-client/refusal";

/** No new question for so long after the user refused one */
export const REFUSED_PAUSE_MS = 60_000;

export interface PairingHost {
  newId(): string;
  /** Ask the user; `answer` is called once unless the returned function closed the dialog before */
  ask(request: PairingRequest, answer: (allow: boolean) => void): () => void;
  /** Connect the app and give it a token */
  connect(request: PairingRequest, origin: string | null): PairingApproved;
}

interface Pairing {
  id: string;
  expires: number;
  state: PairingState;
  timer: ReturnType<typeof setTimeout> | undefined;
  close(): void;
}

// @tg: implements:: [[openspec:external-apps#Connecting an app]]
// @tg: implements:: [[decisions#Apps confirmed in Obsidian with a code]]
export class Pairings {
  /** The latest request; the app may still ask for its answer */
  private last: Pairing | null = null;
  private refusedUntil = 0;

  constructor(private host: PairingHost) {}

  start(request: PairingRequest, origin: string | null): PairingStarted {
    const now = Date.now();
    const busy = this.pending();
    const seconds = (until: number) => Math.max(1, Math.ceil((until - now) / 1000));
    if (busy) throw new Refusal("too-many", "Another app is asking", seconds(busy.expires));
    if (this.refusedUntil > now) throw new Refusal("too-many", "The last request was refused", seconds(this.refusedUntil));
    const p: Pairing = { id: this.host.newId(), expires: now + PAIRING_TIMEOUT_MS, state: { state: "pending" }, timer: undefined, close: () => {} };
    this.last = p;
    p.timer = setTimeout(() => this.pending(), PAIRING_TIMEOUT_MS + 1);
    p.close = this.host.ask(request, (allow) => {
      if (this.pending() !== p) return;
      clearTimeout(p.timer);
      if (allow) p.state = this.host.connect(request, origin);
      else {
        p.state = { state: "denied" };
        this.refusedUntil = Date.now() + REFUSED_PAUSE_MS;
      }
    });
    return { id: p.id, expiresIn: PAIRING_TIMEOUT_MS / 1000 };
  }

  state(id: string): PairingState {
    this.pending();
    if (this.last?.id !== id) throw new Refusal("not-found", "No such request");
    return this.last.state;
  }

  /** The app takes its request back */
  withdraw(id: string) {
    this.state(id);
    if (this.pending()) this.cancel();
  }

  /** The app has its token, so it need not be handed out again */
  tokenUsed(appId: string) {
    if (this.last?.state.state === "approved" && this.last.state.app.id === appId) this.last = null;
  }

  /** Close the dialog, if one is open, and forget the request */
  cancel() {
    const p = this.last;
    this.last = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.state.state === "pending") p.close();
  }

  /** The request that waits for the user, after ending one that waited too long (a hidden window's timers may be late) */
  private pending(): Pairing | null {
    const p = this.last;
    if (p?.state.state !== "pending") return null;
    if (p.expires > Date.now()) return p;
    p.state = { state: "expired" };
    p.close();
    return null;
  }
}

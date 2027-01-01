import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PAIRING_TIMEOUT_MS, type PairingApproved, type PairingRequest } from "@quiet-tasks/app-client";
import { Pairings, REFUSED_PAUSE_MS } from "#app-server/pairing";

const REQUEST: PairingRequest = { app: { name: "Chrome", kind: "chrome" }, code: "123456" };
const ORIGIN = "chrome-extension://abc";
const APPROVED: PairingApproved = { state: "approved", app: { id: "a", name: "Chrome" }, token: "t", vault: { id: "v", name: "V" }, openUrl: "obsidian://open" };

function setup() {
  let ids = 0;
  const answers: ((allow: boolean) => void)[] = [];
  const close = vi.fn();
  const connect = vi.fn(() => APPROVED);
  const pairings = new Pairings({ newId: () => `p${++ids}`, ask: (_, answer) => (answers.push(answer), close), connect });
  return { pairings, answers, close, connect };
}
const refused = (code: string, retryAfter?: number) => expect.objectContaining({ code, retryAfter });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("connecting an app", () => {
  it("gives the token once the user allows it, until the app has used it", () => {
    const { pairings, answers, connect } = setup();
    const { id } = pairings.start(REQUEST, ORIGIN);
    expect(pairings.state(id)).toEqual({ state: "pending" });
    expect(connect).not.toHaveBeenCalled();
    answers[0](true);
    expect(connect).toHaveBeenCalledExactlyOnceWith(REQUEST, ORIGIN);
    expect(pairings.state(id)).toEqual(APPROVED);
    pairings.tokenUsed("a");
    expect(() => pairings.state(id)).toThrow(refused("not-found"));
  });

  it("asks one question at a time, and pauses after a refusal", () => {
    const { pairings, answers, connect } = setup();
    const { id } = pairings.start(REQUEST, null);
    expect(() => pairings.start(REQUEST, null)).toThrow(refused("too-many", PAIRING_TIMEOUT_MS / 1000));
    answers[0](false);
    expect(pairings.state(id)).toEqual({ state: "denied" });
    expect(() => pairings.start(REQUEST, null)).toThrow(refused("too-many", REFUSED_PAUSE_MS / 1000));
    vi.advanceTimersByTime(REFUSED_PAUSE_MS);
    pairings.start(REQUEST, null);
    expect(connect).not.toHaveBeenCalled();
  });

  it("closes the question after its time, and takes no late answer", () => {
    const { pairings, answers, close, connect } = setup();
    const { id } = pairings.start(REQUEST, null);
    vi.advanceTimersByTime(PAIRING_TIMEOUT_MS + 1);
    expect(close).toHaveBeenCalledOnce();
    answers[0](true);
    expect(connect).not.toHaveBeenCalled();
    expect(pairings.state(id)).toEqual({ state: "expired" });
  });
});

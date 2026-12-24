// Between the panel and the background worker, which alone changes the waiting tasks
import type { WaitingTask } from "./backend/backend";

export type Request =
  | { type: "capture"; windowId: number }
  | { type: "waiting" }
  | { type: "flush" }
  | { type: "discard"; key: string };

export type CaptureAnswer = "sent" | "waiting" | "no-access" | "failed";

export interface Answers {
  capture: CaptureAnswer;
  waiting: WaitingTask[];
  flush: null;
  discard: null;
}

/** Sent by the worker to an open panel */
export const WAITING_CHANGED = "waiting-changed";

export const ask = <T extends Request["type"]>(request: Extract<Request, { type: T }>): Promise<Answers[T]> => chrome.runtime.sendMessage(request);

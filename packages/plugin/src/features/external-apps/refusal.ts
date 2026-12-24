// An error a request of an app is answered with
import type { ErrorCode } from "@quiet-tasks/app-client";

export class Refusal extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    /** Seconds after which the app may try again */
    readonly retryAfter?: number
  ) {
    super(message);
  }
}

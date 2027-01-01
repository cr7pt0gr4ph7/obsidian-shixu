// An error a server of the contract answers a request with
import type { ErrorCode } from "#app-client/contract";

export class Refusal extends Error {
  readonly code: ErrorCode;
  /** Seconds after which the app may try again */
  readonly retryAfter: number | undefined;

  constructor(code: ErrorCode, message: string, retryAfter?: number) {
    super(message);
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

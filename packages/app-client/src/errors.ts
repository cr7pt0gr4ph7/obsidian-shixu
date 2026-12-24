// The errors the client rejects with, which tell apart what a user interface has to treat differently
import type { ErrorCode } from "#app-client/contract";

/** The server answered with an error */
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  /** From `Retry-After`, in milliseconds */
  readonly retryAfterMs: number | null;

  constructor(code: ErrorCode, status: number, message: string, retryAfterMs: number | null = null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/** No server of the paired vault answers: Obsidian is not running, the vault is closed or the setting is off */
export class UnreachableError extends Error {
  constructor(message = "Quiet Tasks is not reachable") {
    super(message);
    this.name = "UnreachableError";
  }
}

/** The vault's server is there but does not know this app any more: the user disconnected it, so it has to pair again */
export function isUnpaired(e: unknown): boolean {
  return e instanceof ApiError && e.code === "unauthorized";
}

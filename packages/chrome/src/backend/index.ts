// The one place that chooses the backend
import type { Outbox, TaskBackend } from "./backend";
import { DemoBackend } from "./demo";
import { chromeStorage } from "./storage";

export const createBackend = (): TaskBackend => new DemoBackend(chromeStorage());
export const createOutbox = (): Outbox => new DemoBackend(chromeStorage());

// The one place that decides how the add-on reaches Quiet Tasks
import { createFakeClient, type FakeStorage } from "./fakeClient";
import type { TaskClient } from "./taskClient";

export const createClient = (): TaskClient => createFakeClient(browser.storage as unknown as FakeStorage);

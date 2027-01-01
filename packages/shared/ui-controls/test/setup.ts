import { beforeEach } from "vitest";
import { setIconRenderer } from "#ui-controls/attach";

// Stands in for the host's icons: the name is all the tests look at
beforeEach(() => setIconRenderer((el, name) => el.setAttribute("data-icon", name)));

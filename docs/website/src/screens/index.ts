// The views shown on the page, rendered from the example vault by the plugin's own components: `pnpm website:screens`
import matrix from "./matrix.html?raw";
import month from "./month.html?raw";
import myDay from "./my-day.html?raw";
import weekBoard from "./week-board.html?raw";
import weekList from "./week-list.html?raw";
import whatNow from "./what-now.html?raw";

interface Screen {
  html: string;
  /** The size of the picture before it is scaled */
  width: number;
  height: number;
  /** Where the plugin's view lies in the picture: what sticks out is cut off */
  view: { left: number; top: number; width: number; height: number };
}

export type ScreenName = "my-day" | "week-list" | "week-board" | "matrix" | "month" | "what-now";

export const SCREENS: Record<ScreenName, Screen> = {
  "my-day": { html: myDay, width: 1182, height: 686, view: { left: -12, top: -4, width: 1194, height: 690 } },
  "week-list": { html: weekList, width: 867, height: 642, view: { left: -12, top: -13, width: 902, height: 740 } },
  "week-board": { html: weekBoard, width: 1345, height: 590, view: { left: -14, top: -11, width: 1384, height: 780 } },
  matrix: { html: matrix, width: 765, height: 575, view: { left: -39, top: -17, width: 849, height: 596 } },
  month: { html: month, width: 316, height: 336, view: { left: -32, top: -24, width: 380, height: 400 } },
  "what-now": { html: whatNow, width: 670, height: 435, view: { left: -254, top: 0, width: 1182, height: 686 } },
};

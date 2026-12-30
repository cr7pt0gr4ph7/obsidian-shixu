// Colors and icons of lists and contexts
import { tr, translatedTable } from "@quiet-tasks/i18n";

/** Refined 12-color list theme palette (Shiguangxu-style) */
export const PALETTE = ["blue", "green", "purple", "orange", "teal", "rose", "indigo", "amber", "pink", "sky", "emerald", "slate"];

/** A random theme color other than `current`, so that the color always changes */
// @tg: implements:: [[openspec:task-lists#Random color in the list appearance dialog]]
export function randomColor(current: string): string {
  const others = PALETTE.filter((c) => c !== current);
  return others[Math.floor(Math.random() * others.length)];
}

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Whether a list color is a custom hex color (`#rgb` / `#rrggbb`) rather than a theme color name */
export function isHexColor(color: string): boolean {
  return HEX_COLOR_RE.test(color);
}

/** A hex color (`#rgb` / `#rrggbb`, the `#` optional, any case) as lowercase `#rrggbb`, e.g. a picked one or one to compare; null if it is not one */
// @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]]
export function normalizeHexColor(value: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return null;
  const hex = m[1].toLowerCase();
  return "#" + (hex.length === 3 ? [...hex].map((d) => d + d).join("") : hex);
}

/** A list color as read from a file: a theme color name (lowercased) or a hex color (as written); null for anything else */
// @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
export function listColorValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (PALETTE.includes(v.toLowerCase())) return v.toLowerCase();
  return isHexColor(v) ? v : null;
}

/** Class that shows a list color: `c-<name>` for a theme color; none for a hex color, which `listColorVar` sets inline */
// @tg: implements:: [[openspec:task-lists#List color and icon]]
export function listColorClass(color: string): string {
  return isHexColor(color) ? "" : `c-${color}`;
}

/** Inline value of `--qx-c` for a hex list color (use with `style:--qx-c`); undefined for a theme color, which `listColorClass` sets */
export function listColorVar(color: string): string | undefined {
  return isHexColor(color) ? color : undefined;
}

/** Icons on one page of the icon palette */
export const ICONS_PER_PAGE = 16;

/** Curated list icons (Shiguangxu-style category icons), in the order of the palette's pages */
export const LIST_ICONS = translatedTable<{ id: string; label: string }>(() => [
  { id: "folder", label: tr("icon.folder") },
  { id: "briefcase", label: tr("icon.briefcase") },
  { id: "rocket", label: tr("icon.rocket") },
  { id: "target", label: tr("icon.target") },
  { id: "book-open", label: tr("icon.bookOpen") },
  { id: "home", label: tr("icon.home") },
  { id: "trending-up", label: tr("icon.trendingUp") },
  { id: "flame", label: tr("icon.flame") },
  { id: "heart", label: tr("icon.heart") },
  { id: "star", label: tr("icon.star") },
  { id: "compass", label: tr("icon.compass") },
  { id: "zap", label: tr("icon.zap") },
  { id: "coffee", label: tr("icon.coffee") },
  { id: "globe", label: tr("icon.globe") },
  { id: "award", label: tr("icon.award") },
  { id: "layers", label: tr("icon.layers") },
  // Page 2
  { id: "car-front", label: tr("icon.car") },
  { id: "hand-truck", label: tr("icon.moving") },
  { id: "graduation-cap", label: tr("icon.education") },
  { id: "credit-card", label: tr("icon.payments") },
  { id: "shopping-cart", label: tr("icon.shopping") },
  { id: "plane", label: tr("icon.trips") },
  { id: "user-group", label: tr("icon.people") },
  { id: "wrench", label: tr("icon.repairs") },
  { id: "palette", label: tr("icon.creative") },
  { id: "euro", label: tr("icon.savings") },
  { id: "camera", label: tr("icon.photos") },
  { id: "leaf", label: tr("icon.garden") },
  { id: "dices", label: tr("icon.games") },
  { id: "utensils", label: tr("icon.food") },
  { id: "shirt", label: tr("icon.clothes") },
  { id: "key-round", label: tr("icon.housing") },
  // Page 3
  { id: "basketball", label: tr("icon.ballSports") },
  { id: "martini", label: tr("icon.goingOut") },
  { id: "gift", label: tr("icon.gifts") },
  { id: "stethoscope", label: tr("icon.medical") },
  { id: "ship", label: tr("icon.boating") },
  { id: "flask-conical", label: tr("icon.research") },
  { id: "paw-print", label: tr("icon.pets") },
  { id: "mail", label: tr("icon.mail") },
  { id: "eighth-notes", label: tr("icon.music") },
  { id: "dumbbell", label: tr("icon.training") },
  { id: "trees", label: tr("icon.outdoors") },
  { id: "clapperboard", label: tr("icon.movies") },
  { id: "scale", label: tr("icon.legal") },
  { id: "baby", label: tr("icon.children") },
  { id: "landmark", label: tr("icon.authorities") },
  { id: "shuttlecock", label: tr("icon.badminton") },
]);

/** An English keyword matches as a whole word only: these are short enough to turn up inside others ("car" in "Cards") */
const words = (en: string, zh: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${en})(?![\\p{L}\\p{N}])|${zh}`, "iu");

/** Default icons by keywords in the list's name; the first match counts */
const NAME_ICONS: [RegExp, string][] = [
  [/项目|工程|调试|project/i, "rocket"],
  [/事业|工作|办公|work|job|career|office/i, "briefcase"],
  [/学习|精进|阅读|书|study|learn|read|book/i, "book-open"],
  [/家庭|生活|家|home|family|life/i, "home"],
  [/投资|理财|财务|股|invest|financ|money|stock/i, "trending-up"],
  [/passion|热爱|兴趣|hobby|hobbies/i, "flame"],
  [/健康|运动|健身|health|fitness|sport|workout/i, "heart"],
  [words("competitions?|tournaments?|awards?", "比赛|竞赛|锦标赛|奖项"), "award"],
  [words("cars?|vehicles?|garage", "汽车|车辆|车库"), "car-front"],
  [words("moving|relocation", "搬运|搬迁"), "hand-truck"],
  [words("schools?|university|college|courses?|exams?", "学校|大学|课程|考试"), "graduation-cap"],
  [words("bills?|payments?|subscriptions?|banks?", "账单|付款|支付|订阅|银行"), "credit-card"],
  [words("shopping|groceries", "购物|采购|买菜"), "shopping-cart"],
  [words("travels?|trips?|vacations?|holidays?", "旅行|旅游|度假|假期"), "plane"],
  [words("teams?|meetings?|friends?|people", "团队|会议|朋友"), "user-group"],
  [words("repairs?|maintenance|diy", "维修|修理|保养"), "wrench"],
  [words("arts?|designs?|creative|crafts?", "艺术|设计|创意|手工"), "palette"],
  [words("food|cooking|recipes?|meals?|restaurants?", "美食|做饭|烹饪|食谱|餐厅"), "utensils"],
  [words("photos?|photography|cameras?", "摄影|照片|相机"), "camera"],
  [words("gardens?|plants?|nature", "花园|园艺|植物"), "leaf"],
  [words("games?|gaming", "游戏"), "dices"],
  [words("savings?|budgets?", "储蓄|存钱|预算"), "euro"],
  [words("apartments?|rent|landlord|houses?", "租房|房东|公寓|房子"), "key-round"],
  [words("clothes|clothing|laundry|wardrobe|fashion", "衣服|服装|洗衣|衣柜"), "shirt"],
  [words("basketball|football|soccer|tennis", "篮球|足球|网球"), "basketball"],
  [words("party|parties|bars?|drinks?|cocktails?", "聚会|派对|酒吧"), "martini"],
  [words("gifts?|presents?|birthdays?|christmas", "礼物|生日|圣诞"), "gift"],
  [words("doctors?|dentists?|medical|medicine", "医生|牙医|医疗|看病"), "stethoscope"],
  [words("boats?|ships?|sailing|cruises?", "轮船|帆船|航海"), "ship"],
  [words("research|science|labs?|experiments?", "研究|科学|实验"), "flask-conical"],
  [words("pets?|dogs?|cats?", "宠物"), "paw-print"],
  [words("mails?|emails?|letters?", "邮件|信件"), "mail"],
  [words("music|podcasts?|audio", "音乐|播客"), "eighth-notes"],
  [words("gym|trainings?", "训练|锻炼"), "dumbbell"],
  [words("camping|hiking|outdoors?", "露营|徒步|户外"), "trees"],
  [words("movies?|films?|cinema|series", "电影|影视|剧集"), "clapperboard"],
  [words("legal|laws?|contracts?|insurances?", "法律|合同|保险"), "scale"],
  [words("baby|babies|kids?|child|children", "宝宝|孩子|儿童"), "baby"],
  [words("tax|taxes|government|authorities", "税|政府|政务"), "landmark"],
  [words("badminton", "羽毛球"), "shuttlecock"],
];

/** The icon of a list that has none of its own, from common English and Chinese list names */
// @tg: implements:: [[openspec:task-lists#Default list icon]]
export function defaultListIcon(name: string): string {
  return NAME_ICONS.find(([re]) => re.test(name))?.[1] ?? "folder";
}

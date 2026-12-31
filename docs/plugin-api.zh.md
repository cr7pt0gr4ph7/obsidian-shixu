# 脚本 API

[English](plugin-api.md) | 简体中文

其他插件与脚本（QuickAdd、Templater、Dataview JS、开发者控制台）可以通过插件的 `api` 对象新建、查询、修改和打开任务。简短介绍见 [README](../README.md#-脚本-api)，本页说明全部函数。

```js
const api = app.plugins.plugins["quiet-tasks"]?.api; // 插件未启用或尚未加载时为 undefined
```

除 `on` 外，所有函数都返回 Promise，请使用 `await`。

| 函数 | 作用 |
| --- | --- |
| `version` | `2`；只有已记载的调用行为改变时才会提高。版本 2 用状态 ID 表示状态（版本 1 的 `"done"` 现为 `"completed"`）。 |
| `ready()` | 清单读取完成后 resolve。 |
| `lists()` | 清单名称，按侧边栏顺序。 |
| `addTask(text, options?)` | 按「新建任务」的输入方式解析文本并新建任务；`options`：`list`（未指定时使用 **设置 → Quiet Tasks → 新建与编辑事项 → 外部事项的清单** 中所选的清单）、`parent`（任务引用，新任务成为其最后一个子任务）、`defaults`（文本未给出时使用的字段）。 |
| `addTask(fields)` | 按字段新建任务：`title`（必填，原样使用）、`list`、`parent`、`date`、`startDate`、`deadline`、`time`、`repeat`、`important`、`urgent`、`tags`、`note`、`subtasks`（标题数组）。 |
| `tasks(query?)` | 返回满足 `query` 中所有条件的任务：`list`、`tag`、`status`（状态 ID、`"unknown"` 或 `"any"`；不给 `status` 和 `statusType` 时为所有算作未完成的任务）、`statusType`（状态类型）、`date`（`"today"`、`"tomorrow"`、`YYYY-MM-DD` 或 `{ from, to }`；只有截止日期的任务按截止日期）、`unscheduled`（没有日期、开始日期和截止日期）、`important`、`urgent`、`shelved`、`text`、`subtasks`（`true` 时子任务也单独匹配并返回）。默认只返回顶层任务（含 `subtasks`），按侧边栏与文件顺序。 |
| `get(ref)` | 单个任务，找不到时为 `null`。 |
| `complete(ref, done = true)` | 完成任务（重复任务生成下一次），`false` 时重新打开。 |
| `setStatus(ref, status)` | 设为该 ID 的状态：`"open"`、`"in-progress"`、`"waiting"`、`"scheduled"`、`"unclear"`、`"completed"`、`"failed"` 或在“设置 → Quiet Tasks → 文件夹与文件 → 事项状态”中添加的状态。 |
| `update(ref, changes)` | 修改 `title`、`list`（移到该清单末尾）、`date`、`startDate`、`deadline`、`time`、`repeat`、`important`、`urgent`、`shelved`、`tags`、`note` 及下述时长与关联字段；`null` 删除日期、截止日期、时间、重复规则、预计或实际用时。 |
| `remove(ref)` | 删除任务及其子任务与备注。 |
| `pin(ref)` | 为任务写入块 ID（`^qx-k3m9q2`），使其 `ref` 在改名后仍然有效；除此之外，插件只会为在「受阻于」中选中的事项写入块 ID。 |
| `open(target?)` | 打开视图并显示 `{ section }`（`all`、`matrix`、`schedule`、`unscheduled`、`recurring`、`waiting`、`memos`、`day`、`week`、`month`、`goals`、`stats`）、`{ list }` 或 `{ task }`（在详情抽屉中显示该任务）。 |
| `on("change", callback)` | 任务或清单变化后（通过 API、在视图中、撤销、或清单文件在别处被编辑后）调用 `callback`，每个修改步骤调用一次；返回取消订阅的函数。 |

**任务对象**是不会随之变化的普通副本，字段：`id`、`ref`、`list`、`path`、`title`、`status`（状态 ID，如 `"open"`、`"in-progress"`、`"completed"`、`"failed"`；没有状态定义的勾选框为 `"unknown"`）、`statusType`（`"open"`、`"in-progress"`、`"waiting"`、`"completed"`、`"failed"`、`"other"` 或 `"unknown"`）、`date`、`startDate`、`deadline`、`completedAt`、`createdAt`、`time`、`repeat`、`important`、`urgent`、`shelved`、`postponed`、`estimate`、`spent`（分钟，无则为 `0`）、`goals`（目标名称）、`blockedBy`（受阻于的任务的 `ref`）、`waitingFor`（等待的人）、`waitingSince`、`links`（链接）、`tags`、`note`、`blockId`、`parent`、`subtasks`。

**截止日期、时长与关联**：`addTask`（字段或 `defaults`）与 `update` 还接受 `deadline`、`estimate` 与 `spent`（分钟数或 `"1h30m"`）、`goals`（已有目标的名称）、`blockedBy`（任务引用）、`waitingFor`（姓名或 `"[[Alice]]"`）、`waitingSince` 与 `links`（笔记链接或网址）。数组会替换原有的值，空数组则清除。

**引用任务**：可使用 `id`（到下一次变化事件前有效）、`ref`（有块 ID 时为 `工作#^qx-k3m9q2`，否则为 `工作#给 Anna 打电话`，改名后失效；需要长期保存的引用请先 `pin`）、`{ list, title }` 或 API 返回的任务对象。同名任务有多个时，取其中唯一未完成的那个；仍无法确定时，`get` 与 `open` 取文件中的第一个，修改任务的函数则以 `ambiguous` 拒绝。

**错误**：失败的调用以带 `code` 的 `Error` 拒绝：`not-found`、`ambiguous`、`unknown-list`（API 不会新建清单）、`invalid`（参数缺失或格式错误）；失败的调用不会修改任何文件。

**稳定性**：`api.version` 为 `2` 期间，以上函数、参数、字段、引用形式、视图名称与错误代码保持不变；以后的版本可能增加函数、可选参数、筛选条件、字段与取值。查询语言的函数是另一个对象 `app.plugins.plugins["quiet-tasks"].queries`（`parseQuery`、`serializeQuery`、`problemsOf`、`queryTasks`，见 [`docs/internals/search.md`](internals/search.md)）。插件对象上的其他内容（`store`、`settings` 等）不属于 API。TypeScript 类型声明见 [`packages/plugin/src/plugin-api/api.ts`](../packages/plugin/src/plugin-api/api.ts)；QuickAdd、Templater 与 Dataview JS 的示例见 [英文文档](plugin-api.md#recipes)。

# Interface texts

The English and Chinese texts of Quiet Tasks, and the language they are shown in.

```ts
import { setLang, tr } from "@quiet-tasks/i18n";

setLang("en");
tr("view.matchedTasks", { count: 3 }); // "3 tasks"
```

The texts are in `src/locales/en.json` and `src/locales/zh.json`. Keys are checked against `en.json` when the code is compiled, and a test checks that both files have the same keys.

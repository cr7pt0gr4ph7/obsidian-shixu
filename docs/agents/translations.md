# Translating code comments on the `translated` branch (guide for agents)

The plugin was ported from Shiguangxu (時光序), so most code comments are written
in Chinese. The `translated` branch mirrors `new-staging` with every code
comment translated to English. Nothing else changes. This guide explains how that
branch is built, how to bring it up to date when `new-staging` gets new
commits, and what to do when `new-staging` has been rewritten.

All translations made so far are stored in
[`translation-map.json`](translation-map.json), next to this file.

## 1. Shape of the branch

```
592418d (main~1)
   └─ Merge branch 'staging' into translated   ← 2nd parent: main (6c26056), all initial translations
       └─ Merge branch 'staging' into translated   ← 2nd parent: a merge commit on new-staging
           └─ …                                     ← one per new-staging merge that adds comments
```

- The branch starts at `main~1` (`592418d`), so the first commit can be a real
  merge of `main` (`6c26056`). That merge holds all the initial translations.
- After that there is one merge per first-parent **merge commit** on
  `new-staging`, in order. Its second parent is that `new-staging` commit.
- A `new-staging` merge that adds or changes no Chinese comments is **skipped**,
  because its changes arrive with the next merge. Plain (non-merge) commits on
  `new-staging` are never merged on their own. Always merge the current tip of
  `new-staging` last, so that `translated` stays up to date.
- **Every** merge commit has exactly the message
  `Merge branch 'staging' into translated`. Don't add a `# Conflicts:` block,
  co-author lines or `Claude-Session:` lines.
- The tree of each merge equals the `new-staging` commit it merges, apart from
  translated comment text. Conflicts are therefore always resolved in favour of
  `new-staging`, then translated again.

## 2. What gets translated

Translate:

- Code comments only: `//`, `/** … */`, ` * ` continuation lines, `/* … */` in
  CSS (multi-line comment bodies included), comments after code on the same
  line, and `#` comments (e.g. `.gitignore`).
- Files: `src/*.ts`, `styles.css`, `test/run.ts`, `tools/*.cjs`, `.gitignore`.

Don't translate:

- String literals, regexes, keyword tables, field names (`重要`, `紧急`, `顺延`,
  `排序`, `是`), UI strings and test assertion messages.
- `src/locales/*.json` (the locale files), `*.md`, and `test/out.cjs` (old compiled
  output that has Chinese in code only).

Keep the original Chinese inside a comment when it is an **example of Chinese input
syntax**. Translate the surrounding text only. Examples:

```ts
/** Month-day: 12月9日 / Dec 9 */
* - Repeat: 每天 / 每个工作日 / 工作日 / 每周 / 每月 / 每年 / 每2天 / 每2周 / 每3个月 / 每2年
/** Internal key for the memo root folder category (also compatible with legacy subfolders named "未分类") */
/** Parse `- [ ] title #tag 📅 2026-12-05 ⏰ 09:30 🔁 every month [重要::是] ✅ 2026-12-05` */
```

At the tip of `translated` these are the only Chinese comment lines left: about
18, in `src/dates.ts`, `src/lunar.ts`, `src/main.ts`, `src/store.ts` and
`src/view.ts`.

Terminology follows `src/locales/en.json`. Examples:

- Views and lists: "My day", "My week", "My month", "My lists", "My favorites",
  "Unscheduled", "Inbox"
- Menus and settings: "Pin to favorites", "Set created date"
- Defaults: "No date", "Normal"
- Other terms: 清单 = list, 事项 = task, 侧边栏 = sidebar, 详情抽屉 = detail
  drawer, 胶囊 = pill, 看板 = board/kanban, 象限 = quadrant, 顺延 = postponed

Preserve indentation, comment markers and line endings. `test/run.ts` on `main`
has a CRLF line, so read and write files with `newline=''`.

## 3. The translation map

`docs/agents/translation-map.json` has two parts:

```json
{
 "map": {
  "/** 当前详情抽屉的「保存并关闭」（markDone：同时标记完成） */": "/** \"Save and close\" of the current detail drawer (markDone: also mark as completed) */",
  …
 },
 "keep": [
  "/** Month-day: 12月9日 / Dec 9 */",
  …
 ]
}
```

- **`map`:** each whole source line containing a Chinese comment, with
  leading and trailing whitespace stripped, mapped to its finished English
  line. Keys are whole lines, not just the comment text, so a comment after code
  carries that code in both key and value. Older wordings of a comment stay in
  the map, because rebuilding older commits needs them.
- **`keep`:** finished lines that may still contain Chinese (the input-syntax
  examples). A line in `keep` is left alone and is not reported as missing.

Keys and lines are sorted, one entry per line, so diffs of the file stay readable.
`harvest.py` (below) regenerates the file. Don't edit it by hand: put new
translations in `/tmp/rb/manual.json` and harvest.

The map is built from the history of `translated`. For each merge `M`, `M^2`
is the pure `new-staging` tree and `M` is the same tree with comments
translated. Diffing the two gives `Chinese line → English line` pairs. Later
merges override earlier ones, and `manual.json` overrides everything.

## 4. How a merge is made

To create the merge for a `new-staging` commit `S`, on top of `translated`:

1. `git merge --no-ff -s ours --no-commit S` records `S` as the second parent.
2. `git read-tree -u --reset S` makes the index and working tree exactly `S`
   (this is "take the staging side" for every file).
3. Replace each Chinese comment line with its map entry, keeping the
   leading and trailing whitespace. Lines in `keep` stay unchanged.
4. Translate any line still missing by hand (add it to `manual.json`, reusing
   nearby wording), then apply again.
5. Check that only comment text changed compared with `S`, then commit with
   the fixed message using `git add -u` (never `git add -A`: it would also commit
   untracked build output such as `.test-build/`), and push.

`step.sh` does all of this for one commit.

## 5. Updating `translated` for new `new-staging` commits

### 5.1 Setup

Work in a checkout of `translated`, up to date with `origin/translated`:

```bash
git fetch origin new-staging translated main claude/agent-guide
```

```bash
git checkout translated && git reset --hard origin/translated
```

Create the helper scripts. They live outside the repository, in `/tmp/rb`.
Every script runs from the repository root.

```bash
mkdir -p /tmp/rb && cd /tmp/rb
cat > tr.py <<'EOF'
# Chinese-comment detection and dictionary-based translation.
#   python3 /tmp/rb/tr.py list REF    -> list Chinese comment lines in REF
#   python3 /tmp/rb/tr.py apply       -> translate the working tree, print untranslated lines
import re, json, subprocess, sys, os
MAP = '/tmp/rb/map.json'  # copy of docs/agents/translation-map.json
pat = re.compile(r'[　-〿一-鿿＀-￯]')  # CJK punctuation, ideographs, full-width forms

def comment_of(f, src):
    s = src.strip()
    if s.startswith(('//', '/*', '*', '#')):
        idx = src.index(s[0])
    else:
        mm = re.search(r'(//|/\*)(?=[^"`]*$)', src)  # comment after code
        idx = mm.start() if mm else None
    if f.endswith('.css') and idx is None:  # body line of a multi-line CSS comment
        idx = len(src) - len(src.lstrip())
    if idx is None:
        return None
    c = src[idx:]
    return c if pat.search(c) else None

def files(ref=None):
    cmd = ['git', 'ls-tree', '-r', '--name-only', ref] if ref else ['git', 'ls-files']
    out = subprocess.check_output(cmd).decode().split('\n')
    return [f for f in out if f and 'locales/' not in f and not f.endswith(('.json', '.md'))]

def cands(ref=None):
    res = []
    for f in files(ref):
        try:
            txt = (subprocess.check_output(['git', 'show', f'{ref}:{f}']).decode() if ref
                   else open(f, encoding='utf-8', newline='').read())
        except Exception:
            continue
        for i, l in enumerate(txt.split('\n'), 1):
            if pat.search(l) and comment_of(f, l):
                res.append((f, i, l))
    return res

def load(name, default):
    p = f'/tmp/rb/{name}'
    return json.load(open(p)) if os.path.exists(p) else default

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'list':
        for f, i, l in cands(sys.argv[2]):
            print(json.dumps([f, i, l.strip()], ensure_ascii=False))
        sys.exit()
    M = load('map.json', {'map': {}, 'keep': []})
    D = M['map']; D.update(load('manual.json', {}))
    KEEP = set(M['keep'])
    byfile, miss = {}, []
    for f, i, l in cands():
        s = l.strip()
        if s in KEEP:
            continue
        if s in D:
            byfile.setdefault(f, {})[i] = l[:len(l) - len(l.lstrip())] + D[s] + l[len(l.rstrip()):]
        else:
            miss.append((f, i, s))
    for f, m in byfile.items():
        L = open(f, encoding='utf-8', newline='').read().split('\n')
        for i, v in m.items():
            L[i - 1] = v
        open(f, 'w', encoding='utf-8', newline='').write('\n'.join(L))
    print('applied', sum(len(m) for m in byfile.values()), 'missing', len(miss))
    for x in miss:
        print(json.dumps(list(x), ensure_ascii=False))
EOF
cat > harvest.py <<'EOF'
# python3 /tmp/rb/harvest.py [REF ...]  (default: origin/translated)
# Adds the Chinese -> English pairs found in the merges of each REF (a translated branch)
# to /tmp/rb/map.json, then /tmp/rb/manual.json on top. Later REFs override earlier ones.
# The keep list gains the Chinese comment lines left in each of those merges (input-syntax examples).
import subprocess, difflib, json, sys, os
sys.path.insert(0, '/tmp/rb'); from tr import pat, cands, load, MAP
def sh(*a): return subprocess.run(a, capture_output=True).stdout.decode('utf-8', 'replace')
M = load('map.json', {'map': {}, 'keep': []})
D, K = M['map'], set(M['keep'])
for ref in sys.argv[1:] or ['origin/translated']:
    merges = sh('git', 'log', '--format=%H', '--first-parent', '--reverse', '--merges', ref, '^origin/main').split()
    n = 0
    for m in merges:  # later merges override earlier ones
        for f in sh('git', 'diff', '--name-only', m + '^2', m).split():
            a = sh('git', 'show', f'{m}^2:{f}').split('\n'); b = sh('git', 'show', f'{m}:{f}').split('\n')
            for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
                if op == 'replace' and i2 - i1 == j2 - j1:
                    for x, y in zip(a[i1:i2], b[j1:j2]):
                        if pat.search(x) and x.strip() != y.strip():
                            D[x.strip()] = y.strip(); n += 1
        K |= {l.strip() for _, _, l in cands(m)}
    print(ref, len(merges), 'merges,', n, 'pairs')
D.update(load('manual.json', {}))
M = {'map': dict(sorted(D.items())), 'keep': sorted(K)}
json.dump(M, open(MAP, 'w'), ensure_ascii=False, indent=1); open(MAP, 'a').write('\n')
print(len(D), 'map entries,', len(K), 'kept lines ->', MAP)
EOF
cat > plan.py <<'EOF'
# python3 /tmp/rb/plan.py LAST_MERGED S1 S2 ...: new Chinese comment lines per new-staging merge
import sys, json; sys.path.insert(0, '/tmp/rb'); from tr import cands, load
M = load('map.json', {'map': {}, 'keep': []})
D = M['map']; D.update(load('manual.json', {})); K = set(M['keep'])
P = {l.strip() for _, _, l in cands(sys.argv[1])}
for m in sys.argv[2:]:
    C = {l.strip() for _, _, l in cands(m)}
    new = C - P - K
    print(m, 'new', len(new), 'notInDict', len([x for x in new if x not in D]))
    P = C
EOF
cat > verify.py <<'EOF'
# python3 /tmp/rb/verify.py REF: the working tree may differ from REF only in comment text
import sys, subprocess; sys.path.insert(0, '/tmp/rb'); from tr import comment_of
ref = sys.argv[1]; bad = 0
for f in subprocess.check_output(['git', 'diff', '--name-only', ref]).decode().split():
    a = subprocess.check_output(['git', 'show', f'{ref}:{f}']).decode().split('\n')
    b = open(f, encoding='utf-8', newline='').read().split('\n')
    if len(a) != len(b): print('LEN', f); bad += 1; continue
    for i, (x, y) in enumerate(zip(a, b), 1):
        if x != y:
            c = comment_of(f, x)
            if c is None or x[:len(x) - len(c)] != y[:len(x) - len(c)]:
                print('BAD', f, i, x, '=>', y); bad += 1
print('verify bad=', bad)
EOF
cat > step.sh <<'EOF'
# bash /tmp/rb/step.sh S: create and push the translated merge for new-staging commit S
set -e
# git add -u: read-tree already staged S's files; never pick up untracked build output (.test-build/, main.js)
M=$1
git merge -q --no-ff -s ours --no-commit "$M" >/dev/null
git read-tree -u --reset "$M"
out=$(python3 /tmp/rb/tr.py apply); echo "$out"
if ! echo "$out" | grep -q 'missing 0'; then echo "STOP: translate the lines above into /tmp/rb/manual.json"; exit 1; fi
python3 /tmp/rb/verify.py "$M" | grep -q 'bad= 0' || { python3 /tmp/rb/verify.py "$M"; echo STOP; exit 1; }
git add -u && git commit -q -m "Merge branch 'staging' into translated"
git log --format='%h %p %s' -1
git push -q origin translated
EOF
cat > restart.sh <<'EOF'
# bash /tmp/rb/restart.sh: after new-staging was rewritten, find where translated can restart.
#   T = newest merge on translated whose new-staging parent (S) is still in origin/new-staging
#   X = oldest first-parent commit of origin/new-staging that contains S
for c in $(git log --format=%H --first-parent --merges origin/translated); do
  s=$(git rev-parse "$c^2")
  if git merge-base --is-ancestor "$s" origin/new-staging; then T=$c; S=$s; break; fi
done
for x in $(git rev-list --first-parent --reverse origin/new-staging); do
  if git merge-base --is-ancestor "$S" "$x"; then X=$x; break; fi
done
echo "T=$(git rev-parse --short $T) S=$(git rev-parse --short $S) X=$(git rev-parse --short $X)"
echo "merges to plan (X first): $(git rev-parse --short $X) $(git log --format=%h --first-parent --reverse --merges $X..origin/new-staging | tr '\n' ' ')"
EOF
[ -f manual.json ] || echo '{}' > manual.json
```

Load the map, then harvest the branch's history. This catches translations made
after the map was last saved; normally it adds nothing:

```bash
git show origin/claude/agent-guide:docs/agents/translation-map.json > /tmp/rb/map.json
```

```bash
python3 /tmp/rb/harvest.py
```

### 5.2 Find the new `new-staging` merges

The second parent of the tip of `translated` is the last `new-staging` commit
already merged. If it is no longer part of `new-staging`
(`git merge-base --is-ancestor $(git rev-parse origin/translated^2) origin/new-staging`
fails), `new-staging` was rewritten: go to [section 6](#6-when-new-staging-was-rewritten).

```bash
LAST=$(git rev-parse origin/translated^2); git log --format='%h | %p | %s' --first-parent --reverse $LAST..origin/new-staging
```

Pass the merge commits from that list, oldest first, to `plan.py`:

```bash
python3 /tmp/rb/plan.py $LAST <S1> <S2> …
```

Skip every merge that shows `new 0`, except the tip of `new-staging`, which is
always merged last. `notInDict` counts lines that will need a manual
translation.

### 5.3 Create the merges

```bash
for m in <S1> <S3> …; do bash /tmp/rb/step.sh $m || break; done
```

When `step.sh` stops at `missing N`, the merge is still in progress:

1. Look at each listed line in context (`sed -n '<line-5>,<line+5>p' <file>`), and
   check whether the map has a similar older version (`grep -n '<phrase>'
   /tmp/rb/map.json`) whose wording you can reuse.
2. Add `"<Chinese line, stripped>": "<English line, stripped>"` to
   `/tmp/rb/manual.json`. For an input-syntax example, translate the surrounding
   words, leave the Chinese example as it is, and add the finished line to
   `keep` in `/tmp/rb/map.json`.
3. Finish that merge by hand, then continue the loop with the remaining
   commits:

```bash
python3 /tmp/rb/tr.py apply && python3 /tmp/rb/verify.py <S> && git add -u && git commit -q -m "Merge branch 'staging' into translated" && git push -q origin translated
```

### 5.4 Final checks

```bash
python3 /tmp/rb/tr.py list HEAD | wc -l
```

The count should be about 18, all of them kept input-syntax examples. Then run
the checks:

```bash
npm run build && npm test
```

On branches whose `package-lock.json` still points to `registry.npmmirror.com`
(`translated` and other branches not based on `claude/v2-split-files`), install
with the following if that host is blocked; it leaves the lockfile unchanged:

```bash
npm ci --registry=https://registry.npmjs.org --replace-registry-host=registry.npmmirror.com
```

See [`unit-tests.md`](unit-tests.md#2-install-dependencies) for details.

### 5.5 Save the map

If any translations were added by hand, harvest again and commit the map to
`claude/agent-guide` (in a separate worktree, so the `translated` checkout
stays as it is):

```bash
python3 /tmp/rb/harvest.py
```

```bash
git worktree add /tmp/agent-guide claude/agent-guide && cp /tmp/rb/map.json /tmp/agent-guide/docs/agents/translation-map.json
```

```bash
cd /tmp/agent-guide && git commit -am "docs(agents): update translation map" && git push origin claude/agent-guide
```

## 6. When `new-staging` was rewritten

When `new-staging` is force-pushed with a partly rewritten history, the
`translated` merges after the rewrite point no longer belong to it. Restart
from the last commit that both histories share:

1. Save the old branch and make sure the map has every translation from it:

```bash
git branch -f backup/translated-before-rewrite origin/translated && python3 /tmp/rb/harvest.py backup/translated-before-rewrite
```

2. Find the restart point:

```bash
bash /tmp/rb/restart.sh
```

   It prints:
   - `T`: the newest merge on `translated` whose second parent `S` is still
     contained in `new-staging`.
   - `X`: the oldest first-parent commit of `new-staging` that contains `S`.
   - The list of `new-staging` merges to plan, `X` first.

   `S` may only be reachable through a second parent. In December 2026 the old
   merge `6fd83c7` survived as the second parent of the rewritten commit
   `1e8fc8a`. That is why the list starts at `X`, not at `S`.
3. Reset `translated` to `T` and force-push (this is the only force-push):

```bash
git checkout translated && git reset --hard <T> && git push -f origin translated
```

4. Run `python3 /tmp/rb/plan.py <S> <the list from restart.sh>`, and continue as in
   [5.3](#53-create-the-merges)–[5.5](#55-save-the-map). Rewritten commits often have
   the same tree as before, and their merges come out identical to the old ones
   apart from the parent.

## 7. Rebuilding the branch from scratch

To rebase `translated` onto a different staging branch:

1. Save the old branch (`git branch backup/translated-old origin/translated`)
   and load and harvest the map as in 5.1.
2. `git checkout -B translated 592418d`, then
   `bash /tmp/rb/step.sh 6c26056` (the merge of `main`). The map contains the
   older wordings of `main`'s comments, so nothing should be missing. The first
   push after this must be a force-push (`git push -f origin translated`).
3. Run `plan.py 6c26056 <all first-parent merges of the new staging branch>`
   and continue as in 5.3.

## 8. Pitfalls seen before

- **Line endings:** Python's default text mode turns `\r\n` into `\n`, so always
  use `newline=''`. `verify.py` catches this as a `BAD` line.
- **Build output:** `npm test` writes `.test-build/run.cjs`, and `main`'s
  `.gitignore` doesn't ignore it. An earlier `git add -A` committed it into the
  `main` merge. Always stage with `git add -u`.
- **Unicode ranges in grep:** grep with `\x{…}` CJK ranges fails ("code point
  value too large"). Use the Python scripts instead.
- **Message suffixes:** `git merge` without `-m` adds a `# Conflicts:` block, and
  tooling may add `Claude-Session:` lines. Both are unwanted on these merges.
- **Pushing without approval:** don't push `translated` unless the user asked
  for it in this request.

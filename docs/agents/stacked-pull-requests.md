# Stacked pull requests

Use a GitHub **stack** whenever pull requests build on each other. A stack is an object of its own on GitHub: only
with it does GitHub merge the pull requests in order and point the remaining ones at the right base branch.

**Chained base branches alone are not a stack.** Pull requests #125 to #130 were opened with chained bases
(`v2` ← 125 ← 126 ← …) but without a stack. Merging them put #126 to #130 into each other's branches: GitHub showed
all as merged, while `v2` only got #125. The rest needed another pull request with conflicts to resolve.

## When to stack

- Stack when a change needs code from another open pull request, or when one large change is easier to review in parts.
- Don't stack independent changes. Open each one against `v2`.
- All branches must be in this repository. Stacks across forks aren't supported.
- `v2-staging` only takes pull requests whose base is `v2`, so of a stack it contains just the bottom one.

## Create a stack

1. Branch the first change off `v2`, and each further one off the branch below it. Push all of them.

2. Open the pull requests from bottom to top. The bottom one has the base `v2`; each other one has the **head branch of
   the pull request below** as its base:

   ```bash
   gh api repos/cr7pt0gr4ph7/obsidian-shixu/pulls -f title='feat: …' -f head=claude/v2-part-2 -f base=claude/v2-part-1 -F body=@body.md
   ```

3. Create the stack, with the numbers in order **from bottom to top**:

   ```bash
   echo '{"pull_requests":[201,202,203]}' | gh api -X POST repos/cr7pt0gr4ph7/obsidian-shixu/stacks -H 'X-GitHub-Api-Version: 2026-03-10' --input -
   ```

   The answer holds the stack's `number`. A 422 means that the pull requests don't form a chain: each base branch must be
   the head branch of the one before.

   Do this right after opening the pull requests, without long checks in between: the user may merge the lower ones
   meanwhile, which deletes their branches. Opening the next one then fails with a 422 (`"field":"base"`); check
   `pulls?state=all`, and start the stack with the lowest one that is still open, on `v2`.

4. **Check it** (next section). Don't report a stack as created before this shows all its pull requests.

With GitHub CLI 2.90 or later and the `gh stack` extension, `gh stack link --base v2 201 202 203` does the same. In
cloud sessions `gh` may only reach the REST API; the calls above work there.

## Check a stack

Find the stack of a pull request:

```bash
gh api 'repos/cr7pt0gr4ph7/obsidian-shixu/stacks?pull_request=201' -H 'X-GitHub-Api-Version: 2026-03-10' --jq '.[] | "\(.number) base=\(.base.ref) \([.pull_requests[].number])"'
```

An empty answer means that there is no stack, even if the base branches are chained.

## Change a stack

| Goal | Call (below `repos/cr7pt0gr4ph7/obsidian-shixu`) |
| --- | --- |
| Add pull requests on top | `POST stacks/<number>/add` with `{"pull_requests":[204]}`; the base of the first one is the head branch of the current top |
| Take a stack apart | `POST stacks/<number>/unstack`; merged pull requests stay in it |
| Change the order, remove one from the middle | No call for it: take the stack apart, fix the base branches, create it again |

After a change to a lower branch, bring it into every branch above it, from bottom to top, and push them all. GitHub
wants a linear history to merge a stack, so rebase the upper branches instead of merging into them. If GitHub finds
the history isn't linear, the pull request page shows a "Rebase stack" button.

## Merging

The user merges. A stack is merged from the bottom up:

- Merging a pull request also merges every open one **below** it, into the base of the stack (`v2`).
- Merging the top one merges the whole stack.
- The ones above stay open, and GitHub points the next one at `v2`.

Afterwards, check that the changes really are in `v2`. "Merged" on a pull request only says that it went into *its* base
branch:

```bash
git fetch origin v2 && git merge-base --is-ancestor <head commit> origin/v2 && echo "in v2"
```

After a squash or rebase merge the commits differ; compare the changed files with `git diff` instead.

## In the description

Start the description of every pull request but the bottom one with the one it builds on, e.g. `_Based on #201._`, and
describe only what this pull request adds.

## Sources and what was checked

- GitHub Docs: [REST API for stacks](https://docs.github.com/en/rest/pulls/stacks),
  [About stacked pull requests](https://docs.github.com/en/pull-requests/get-started/about-stacked-prs),
  [Merging stacked pull requests](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-stacked-pull-requests),
  [CLI commands](https://docs.github.com/en/pull-requests/reference/stacked-prs-cli-commands).
- Checked in this repository on 2026-12-22: listing stacks through the REST API works, and #125 to #130 had no stack.
  Changing and merging a stack are described as in GitHub's documentation and not tried yet.
- Creating one works as described: stack 180 with five pull requests, on 2026-12-24.

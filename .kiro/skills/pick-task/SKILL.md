---
name: pick-task
description: Take an approved GitHub issue from car-lease and carry it through plan, implementation and PR, respecting the human gates in AGENTS.md. Use when asked to work on the next task or on a specific issue number.
---
# Pick and execute a task

1. List open issues labeled `status:approved`. If the user named an issue, fetch it and confirm it carries `status:approved`. If it doesn't, stop and say so.
2. If more than one is available and none was named, show the list and ask which to take.
3. Read the issue and its comments. If acceptance criteria are missing or unclear, comment with questions, add `status:blocked`, stop.
4. Unless the issue has `size:small`: post a plan comment (scope, files, tests, risks). Then STOP and tell the user the plan awaits `status:plan-approved`. On a later run, re-fetch labels and continue only if the label is there.
5. `git switch -c feat/<n>-<slug>` from an up-to-date `main`. Swap `status:approved`/`plan-approved` for `status:in-progress`.
6. Implement following the hard rules in `AGENTS.md` and the matching `.kiro/steering/` file (`domain.md`, `catalogue.md`, `ui.md`). Add or update tests for domain changes.
7. Run `npm run check` (typecheck + tests) (and for UI changes `npm run build` + `npm run smoke`). Fix failures. Do not weaken tests.
8. Commit, push the branch, open a PR ("Closes #<n>") with the AC → check list, "Not verified" and the test output. Once CI `verify` is green, swap `status:in-progress` for `status:needs-review`.
9. Stop. Do not merge.

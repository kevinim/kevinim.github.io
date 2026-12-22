# Shared dashboard shell QA consolidation (2026-12-21)

Extends `GITHUB_ACTIONS_COST_POLICY_20261201.md`. Test coverage is kept; duplicate starts are removed.

## Problem

`index.html`, `home-lookup-v2.js`, `district-registry.js` and a few other shared files were listed in the
path filters of up to 42 workflows. One change to `index.html` started 44 to 52 workflow runs, each with its own
checkout, npm install and Chromium download. The same test file ran in up to 11 of them.
After merge, 17 path-scoped workflows then ran again on `main`, on the tree the PR had already tested.

## Rules now

1. A file in `sharedPaths` of `scripts/ci/shared-shell-suite.json` starts `shared-shell-qa.yml`, which runs each
   check once. Feature workflows no longer list those files; they still run for their own feature files.
2. New browser or Node checks that depend on a shared file go into the suite manifest, not into a new workflow.
3. Path-scoped workflows have no `push` trigger. `main` requires an up-to-date branch, so the merged tree was
   already tested. On `main`, `verify`, the security gate, school data preflight and the live post-deploy checks stay.
4. `tests/ci-shared-shell-suite.test.cjs` runs in the required `verify` job and fails if a shared file is added
   back to a feature workflow, or if a consolidated workflow runs a check that the suite does not.

## Deliberately unchanged

- `verify` and the security gate run on every PR. Branch protection is not changed.
- `tx-browser-performance.yml` (needs a baseline worktree) and `agent06-runtime-privacy-release-qa.yml` (privacy
  regression) keep their own triggers on shared files.
- The six scheduled workflows are all weekly and took about 3 runner minutes a week in December. None is daily.
- Checks that only call third-party live services and read no shared file are listed in `notInSuite` with the reason.

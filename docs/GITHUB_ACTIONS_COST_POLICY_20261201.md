# TX GitHub Actions cost-control policy — 2026-12-01 (UTC)

This is a **cost/trigger audit**, not permission to bypass release quality, weaken branch protections or remove the existing Pages postdeployment checks.

## Measured evidence (GitHub Actions API)

- Repository `kevinim/kevinim.github.io`: **106 workflow YAML files** at the prechange `main` baseline `bbc4b5e1c634e192910309ecd3d6155a4f629967`.
- `event=pull_request&created=2026-11-25..2026-11-30`: **2,500 workflow-run records** (not 2,500 minutes, jobs or unique PRs).
- `event=deployment_status&created=2026-11-25..2026-11-30`: **84 workflow-run records**; skipped/cancelled runs do not prove billable runner time. One successful postdeployment smoke is the gate.
- `event=schedule&created=2026-11-01..2026-11-30`: **37 scheduled runs** across 11 workflows, including 11 McKinney runs before the weekly change.
- Actual paid minutes, current billing balance, and plan reset were **not** available from these endpoints. Do not convert run records to dollars.

## Actions completed before this change

- #440: optional CFB experimental raster research/manual execution only.
- #441: prevent duplicate CFB core-security job on main-bound PRs.
- #439: McKinney same-grade candidate protection, required regression, merged and Pages/real-site verified.
- #442: McKinney live Finder source monitor daily → Wednesday weekly; manual/PR checks retained.
- #443: workplace/healthcare/winter Chromium QA scoped to actual related feature modules.

## This PR: eliminate static snapshot cron and unrelated broad path triggers

### Scheduled checks removed (PR + manual remain)

| Workflow | Old schedule | Rationale |
| --- | --- | --- |
| `audit-actions-write-scopes.yml` | Weekly Wed | Permission/configuration scan of checked-in YAML; PR changes and on-demand audit suffice |
| `audit-external-api-contract.yml` | Weekly Mon | Offline source marker/contract audit (does not call providers); PR changes and on-demand suffice |
| `audit-gis-upload-links.yml` | Weekly Mon | Offline trust tests plus isolated Chromium negatives against checked-in reviewed.html/GeoJSON guard |
| `audit-school-provenance.yml` | Weekly Mon | Offline immutable school provenance/metadata scan; no live district requests |
| `audit-visitor-xss.yml` | Weekly Mon | Offline source/XSS Chromium negatives; continue on matching PRs, and available on demand |

This removes **five scheduled workflow starts and seven scheduled jobs per week** (one, one, two, one, two jobs respectively), or approximately 20–23 starts / 28–35 jobs in a 4–5-week month. The actual minutes saved depend on job runtimes; these are **projections**, not billing evidence.

### Automatic PR scope narrowed

- `audit-gis-upload-links.yml`: replaced blanket `features/**` and `data/**` with its actual reviewed.html upload-guard/bootstrap inputs; explicitly covers `school-boundary-match.js`. General school-data validation and broad XSS PR checks remain unchanged.
- `audit-external-api-contract.yml`: replaced unrelated `features/**` with the actual scanned `features/reviewed-bootstrap.js`; other HTML, home lookup, backend, environment and audit inputs remain protected.
- `tests/ci-workflow-efficiency.test.cjs` prevents blanket triggers and missing source paths; runs inside protected unfiltered `verify`.

## Tests and schedules intentionally retained

- Every main-bound PR: unfiltered named `verify`, unfiltered Public Production security gate (non-deploying), PR changed-secret scanning and browser public preview.
- Every main push: named `verify`, release security including full-history secret scan, school data preflight and Pages deployment.
- Schedule: `public-release-security.yml` (weekly), `live-public-privacy.yml` (weekly), `audit-live-public-headers.yml` (weekly), `live-official-school-sources.yml` (weekly), `mckinney-official-finder-source-qa.yml` (weekly), `track-b-live-production-smoke.yml` (weekly).
- Deployment status: Pages live school-map browser smoke. Multiple skipped deployment_status events are not treated as proof of spend; do not remove the single successful live check.
- Changed-file PR QA: school/GIS, UI, accessibility, XSS, provider policy, data, security and scoped browser/performance checks remain.
- Experimental CFB/Denton/reconstruction/optional deep tests: keep path-scoped or manual; do not enable old blanket branch jobs.

## Operating protocol for ChatGPT, Claude and Codex

1. Check current `main`, PR list, required status names and current live Pages run before changing CI.
2. Work on one cost-change branch/PR; do not dispatch or rerun all 106 workflows. Use local Node/static tests when possible, then only natural PR CI. Do not force checks green, and do not change protections.
3. Keep PR changes minimal, preserve concurrency/read-only permissions, required `verify`, mandatory security, source QA and postdeploy smoke.
4. After all latest-head required checks succeed, merge with expected SHA; confirm main exact SHA, Pages build/deploy success and one real-site postdeploy smoke.
5. Record observed run counts versus estimated monthly savings separately in Issue #378. Do not claim Billing recovery without a Billing record.
6. Prosper 2026–27 audited 31-zone/43-point baseline remains COMPLETE and frozen; 2027–28 sources are monitored by #438, not repeatedly re-audited.

**Separate Public Production remains NO-GO; current family Pages is not a grant of provider redistribution or exact home/school enrollment certification.**

## Addendum — narrow XSS Chromium to actually inspected sources

The legacy `audit-visitor-xss.yml` `pull_request` trigger matched all `features/**` and `data/**` edits, even though its static source-sink audit and isolated negative-browser fixtures only read a fixed set of scripts and HTML/CSS sources. The browser also reads `texas-address-suggest.js` and `features/candidate-suitability.css`, which were missing from the prior trigger list.

The filter is now pinned to every inspected source, and a required `verify` test crosschecks it against `SINK_LIMITS`. General security is **not** path-skipped: `public-release-security.yml` remains unfiltered for every main-bound PR, while the `verify` job runs regardless of paths. Actual deployed-site privacy, GIS trust and school correctness checks are unchanged. This avoids **unrelated data-only PRs** initiating two standalone XSS audit jobs (one isolated Chromium), without claiming the limited source-sink audit covers every possible future UI module. Re-run full suite manually for broad security release review.

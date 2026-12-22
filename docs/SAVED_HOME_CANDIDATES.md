# Saved home candidates and three-way comparison

Scope: save rental candidates by address, keep notes on each, and compare three at a time.

| Part | File |
| --- | --- |
| Validation, JSON format, browser storage | `features/candidate-store.js` |
| Screen state, comparison cards, location lookup | `candidate-compare.js` |
| Saved list, backup buttons, side-by-side table | `features/candidate-library.js`, `.css` |

## What is stored

`localStorage['tx-dashboard-home-candidates-v1']`, up to 30 homes, on this browser only: typed address, listing link,
monthly rent, photo check, three travel times, visit status, lease review status, memo, and whether the home is compared.

Coordinates, the geocoder's matched address and school names are **not** stored. Geocoding uses `forStorage=false`, and a
stored school could outlive its evidence. After a reload the user presses "위치·학교 조회" for a home; opening the page
sends no saved address anywhere.

## Rules

- `candidate-compare.js` and `features/candidate-library.js` never touch browser storage. The runtime privacy audit
  (`scripts/audit-runtime-privacy-assets.cjs`) allows it in the store module only.
- Schools on a card go through `candidateSchoolHtml`, plus the live McKinney check. The table copies the card's result.
- Import adds and updates (newest edit wins) and never deletes. A file with another format or version changes nothing.
- Listing links must be plain `https://`. They are opened by the user and never fetched.
- The UAT pages do not load the store and keep the earlier memory-only behavior.

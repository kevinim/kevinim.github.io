# Saved home candidates and three-way comparison

Scope: save rental candidates by address, keep notes on each, and compare three at a time.

| Part | File |
| --- | --- |
| Validation, JSON format, browser storage | `features/candidate-store.js` |
| Screen state, comparison cards, location lookup | `candidate-compare.js` |
| Travel times to the workplace and destinations A/B (loaded once a home or destination is saved) | `features/candidate-commute.js` |
| Destination form, saved list, backup buttons, side-by-side table | `features/candidate-library.js`, `.css` |

## What is stored

`localStorage['tx-dashboard-home-candidates-v1']`, up to 30 homes, on this browser only: typed address, listing link,
monthly rent, photo check, three travel times, visit status, lease review status, memo, and whether the home is compared. The same entry holds destinations A and B: an optional
name and the address as typed. They stay when all homes are deleted, and are removed by saving empty fields.

When a street is typed without its direction ("700 Coleman St"), the search asks which address is meant. The one the user
presses becomes the entered address, as with an autocomplete choice, and is saved as such. A home already saved under the
unclear text is updated, not duplicated. A choice never answers a different house number or a missing unit.

Coordinates, the geocoder's matched address and school names are **not** stored. Geocoding uses `forStorage=false`, and a
stored school could outlive its evidence. An address searched without picking a suggestion is therefore saved as typed.
Punctuation, "USA" and "Texas"/"TX" are ignored when deciding whether two addresses are the same home. After a reload the user presses "위치·학교 조회" for a home. Without a saved
destination A or B, opening the page sends no saved address anywhere; with one, see below.

## Destinations A and B

The user names two places and saves their addresses in "목적지 A·B 설정". Saving is the consent for automatic calculation,
and the form says what is sent. From then on `features/candidate-commute.js` fills in missing times by itself when a home
is saved or located, when another address is searched (one line under the search box), or when a destination changes.

- Saved homes are included once the comparison section is within 300 px of the screen. On a computer that is on opening
  the page; on a phone it is after scrolling. A reload therefore sends saved homes and destinations again.
- Estimates are keyed by home coordinates and destination text, in memory only. A changed address has no old time to show.
- A failed automatic run is not repeated until something changes or the user presses "이동시간 다시 계산".
- While a time is being fetched the cards and the table say "계산 중"; "미계산" means it was tried and failed, or needs a click.
- Compared homes are 후보 1·2·3, so that letters mean only destinations A and B.
- Typed minutes win on the cards. They belong to a place: saving a different address clears them (undo restores both),
  renaming or adding an address to a named place keeps them.
- Church and ballet minutes typed before this existed are read as A and B, with those names and no address.
- Import fills empty destinations. If both sides have different places in a slot, this browser's place stays and the
  file's minutes for that slot are ignored.

## Commute estimate

The workplace is calculated together with A and B. Without them, "저장된 집 이동시간 계산" runs it on a click. It uses the destination in the 출퇴근 경로 panel, or the only registered workplace when that field is
empty. A run locates the destinations and any unlocated saved homes (Esri), then sends one OSRM `table` request for both
directions. Estimates live in memory and disappear when the destination or a home's location changes.

- Without a workplace the table leaves out the commute and fuel rows and offers "직장 정하기".
- Times are free-flow road estimates. They never mark the 30-minute goal as met, and a typed rush-hour time takes priority.
- Homes that Esri places only at a street, ZIP or city center are left out and named in the status line.
- Monthly fuel uses the days, MPG and grade of the existing cost panel and the dated AAA snapshot (refused after 30 days).
  Tolls and parking are not included. Google Maps links let the user check rush hour and a toll-free route.

## Rules

- `candidate-compare.js` and `features/candidate-library.js` never touch browser storage. The runtime privacy audit
  (`scripts/audit-runtime-privacy-assets.cjs`) allows it in the store module only.
- Schools on a card go through `candidateSchoolHtml`, plus the live McKinney check. The table copies the card's result.
- Import adds and updates (newest edit wins) and never deletes. A file with another format or version changes nothing.
- Listing links must be plain `https://`. They are opened by the user and never fetched.
- The UAT pages do not load the store and keep the earlier memory-only behavior.

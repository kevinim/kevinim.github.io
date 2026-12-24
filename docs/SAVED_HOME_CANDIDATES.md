# Saved home candidates and three-way comparison

Scope: save rental candidates by address, keep notes on each, and compare three at a time.

| Part | File |
| --- | --- |
| Validation, JSON format, browser storage | `features/candidate-store.js` |
| Screen state, comparison cards, location lookup | `candidate-compare.js` |
| Travel times to the workplace and destinations A/B (loaded once a home or destination is saved) | `features/candidate-commute.js` |
| Reference monthly cost: rate tables, averages, total (loaded with the times) | `features/candidate-costs.js` |
| Destination form, saved list, backup buttons, side-by-side table | `features/candidate-library.js`, `.css` |

## What is stored

`localStorage['tx-dashboard-home-candidates-v1']`, up to 30 homes, on this browser only: typed address, listing link,
monthly rent, typed monthly costs, photo check, three travel times, the day the user marked the zoned schools as checked, visit status, lease review status, memo, and whether the home is compared. The same entry holds destinations A and B: an optional
name and the address as typed. They stay when all homes are deleted, and are removed by saving empty fields.

When a street is typed without its direction ("700 Coleman St"), the search asks which address is meant. The one the user
presses becomes the entered address, as with an autocomplete choice, and is saved as such. A home already saved under the
unclear text is updated, not duplicated. A choice never answers a different house number or a missing unit.

Coordinates, the geocoder's matched address and school names are **not** stored. Geocoding uses `forStorage=false`, and a
stored school could outlive its evidence. An address searched without picking a suggestion is therefore saved as typed.
Punctuation, "USA" and "Texas"/"TX" are ignored when deciding whether two addresses are the same home. After a reload the user presses "위치·학교 조회" for a home. Opening the page sends
no saved address anywhere, unless destination A or B is saved or a workplace was calculated before; see below.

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

The workplace is calculated together with A and B. Without them, the first run needs a click on "저장된 집 이동시간 계산" or
on "저장하고 통근 계산" under the table. Both say that later runs start by themselves, also after a reload, until the
workplace is emptied. It uses the destination in the 출퇴근 경로 panel, or the only registered workplace when that field is
empty. A run locates the destinations and any unlocated saved homes (Esri), then sends one OSRM `table` request for both
directions. Estimates live in memory and disappear when the destination or a home's location changes.

- Without a workplace the table leaves out the commute and fuel rows and offers "직장 정하기", a small form under the table.
- The destination field is remembered in `localStorage['tx-dashboard-workplace-current-v1']` (address as typed or picked, and
  whether later runs are automatic) by `features/commute/workplace-destinations.js`. Emptying the field removes it. It is not
  part of the JSON backup.
- Only a complete address (number and TX) counts, and only after a suggestion is picked or the field is left. Until then
  the previous workplace stays in use.
- Destinations A and B without an address or typed minutes take no table row and no row on the cards.
- Times are free-flow road estimates. They never mark the 30-minute goal as met, and a typed rush-hour time takes priority.
- Homes that Esri places only at a street, ZIP or city center are left out and named in the status line.
- Monthly fuel uses the days, MPG and grade of the existing cost panel and the dated AAA snapshot (refused after 30 days).
  Tolls and parking are not included. Google Maps links let the user check rush hour and a toll-free route.

## Reference monthly cost

The rent is the main figure. Below it, "월 총비용 (참고)" adds estimates that the user can replace in the edit form of each
home. A typed amount wins, 0 means nothing to pay, and an empty field uses the estimate.

| Item | Estimate | Checked 2026-12-23 |
| --- | --- | --- |
| Electricity | [EIA table 5A](https://www.eia.gov/electricity/sales_revenue_price/pdf/table_5a.pdf), Texas average | 2024: $163.72 for 1,096 kWh. EIA lists no later release of this table |
| Renters insurance | [NAIC through Triple-I](https://www.iii.org/fact-statistic/facts-statistics-renters-insurance), Texas average | 2023: $201 a year |
| Water, sewer, drainage | City rate table at 8,000 gallons | [Allen](https://www.cityofallen.org/departments/community_services/utility_billing/water_and_waste_service_rates.php) and [McKinney](https://www.mckinneytexas.org/1453/Rates---Residential) from 2026-10-01, [Prosper](https://ecode360.com/44919518) from 2026-10-15, [Lewisville](https://www.cityoflewisville.com/our-services/utility-service-information/rate-information) (no date printed), [Flower Mound](https://www.flowermound.gov/596/Residential-Rates) FY 2026-2027 |
| Trash and recycling | City rate table, one cart each | Allen $20.32 + $0.57 hazardous waste, McKinney $20.99, [Prosper](https://www.prospertx.gov/DocumentCenter/View/2737) $23.33 from 2026-02-01, Lewisville $15.76, Flower Mound $20.40 |
| Commute fuel | The commute estimate below | Needs a workplace |
| Gas, internet, tolls | None: no reliable local average found | Typed only |

- 8,000 gallons is what [Prosper bills](https://www.prospertx.gov/DocumentCenter/View/5987/2026-Residential-Water-and-Wastewater-Rates) a home without a winter history. The other cities use the same amount so that homes compare.
- Rates are for a single-family home inside the city with the smallest meter and, in Prosper, a lot under 10,000 sq ft.
  Tax is left out, and so is Prosper's trash fuel surcharge, whose amount is not published.
- Lewisville's page was read as a stored copy without a date. utility-rates.com read the same water and trash figures there on 2026-10-24.
  Its new-customer sewer maximum, $30.59, equals $13.00 + 5.025 × $3.50, so sewer stops at 5,025 gallons.
- [Flower Mound](https://www.flowermound.gov/596/Residential-Rates) was read in a browser on 2026-12-24 (FY 2026-2027, no exact start date). Its site refuses automated
  readers. $63.33, the sewer maximum without a winter average, equals $28.53 + 6 × $5.80, so sewer stops at 8,000 gallons.
- The city is read from the typed address. A mailing city can differ from the city that bills the home.
- Amounts count in the totals while they are typed and are saved when the field is left.
- With the items open, fuel is one of them, so the lines add up to the total. Closed, fuel has its own row.
- The total is bold and smaller than the rent, which stays the largest figure at every width.
- The total names every missing item and needs the rent. "가장 낮음" appears on it only when every
  home has a total and the cheapest leaves out no item that another home counts, since that item could change the order.
- Cities change rates each October. Update `CITIES`, `CHECKED` and `REVIEW_FROM` together; from `REVIEW_FROM` on, the note
  warns that the tables may be old.
- `monthlyCosts` was added without a new file version: older files import with empty costs.

## Remaining checks

Each saved home shows five checks in the same order, and the table lists the open ones. There is no score, count or
ranking. Pressing one opens the field that closes it. The rules are in `remainingCandidateChecks` (`candidate-compare.js`).

| Check | Closed when |
| --- | --- |
| 배정 | The user ticks that the district's own finder was checked. A map zone never closes it |
| 통근 | Rush-hour minutes are typed. The free-flow estimate does not close it |
| 비용 | The rent is typed and every cost item has an amount. Reference estimates count, and the text says how many |
| 방문 | 방문 완료 or 방문 안 함 |
| 계약 | 계약서 검토 완료. "확인할 점 있음" stays open |

- The assignment mark is stored as a date only, never a school name (`assignmentCheckedOn`; older files import as unmarked).
  It is cleared when the home's address is corrected. It does not expire, so check again when zones change for a new school year.
- The comparison card shows the mark as the user's own, and keeps showing a dispute between map sources.
- The finder link appears in the edit form of a home that was located in this visit and has one clear district.

## Rules

- `candidate-compare.js` and `features/candidate-library.js` never touch browser storage. The runtime privacy audit
  (`scripts/audit-runtime-privacy-assets.cjs`) allows it in the store module only.
- Schools on a card go through `candidateSchoolHtml`, plus the live McKinney check. The table copies the card's result.
- Import adds and updates (newest edit wins) and never deletes. A file with another format or version changes nothing.
- Listing links must be plain `https://`. They are opened by the user and never fetched.
- The UAT pages do not load the store and keep the earlier memory-only behavior.

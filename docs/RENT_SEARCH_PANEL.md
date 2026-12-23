# Rental search panel

The panel "내가 보는 동네, 렌트 매물 연결" is a production feature. The files keep their old `-uat` names
(`features/dfw-rent-map-uat-core.js`, `features/dfw-rent-map-uat.js`) because reviewed baselines refer to them.

- **Saved conditions:** `localStorage['tx-dashboard-rent-filters-v1']`, this browser only. The ZIP is not saved,
  so the default area and map view do not change. An invalid range is not saved. 필터 초기화 removes the record.
- **What Redfin applies:** `FILTER_CHECK` in the core file records, per condition, what Redfin's own page did.
  Conditions without an entry are shown as not yet confirmed. `unsupported` ones are left out of the link and
  labelled in the form. Update `results` and `checkedAt` together, only after looking at Redfin in a browser.
  Do not automate this check and do not collect listings.
  Last check 2026-12-22: two links for ZIP 75093 (houses and apartments, all 13 conditions set). Redfin's filter
  panel showed every one as selected. With no exact match it listed "closely match" homes outside the conditions.
- **Listing to candidate:** the form reads a suggested address from the text of a Redfin link, never from the page.
  On submit it saves the home through `CandidateBook.addListing` and runs the same location and school lookup as
  "위치·학교 조회". Schools appear only on the comparison cards, with their evidence warnings.

Rollback: revert the merge commit. Leftover saved conditions are harmless.

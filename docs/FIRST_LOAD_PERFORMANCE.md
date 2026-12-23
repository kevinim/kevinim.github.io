# First page load

Measured 2026-12-23 in Chromium against a local gzip server, 1.6 Mbps with 150 ms latency, third-party services offline. Local figures, not a production measurement.

| | Before | After |
| --- | ---: | ---: |
| Map with ZIP shapes and ratings ready (slow connection) | 16.4 s | about 5.5 s |
| Same-origin transfer, without the Plano fallback file | 1,083 KB | 846 KB |
| Same-origin data after decompression, without that file | 4.3 MB | 3.4 MB |

`plano-locator-reference.geojson` (458 KB) downloads only when the live Plano service fails, so it is left out of the table.

## What changed

1. **Scripts start together.** Chromium stops looking ahead for scripts once the CSP is set in a `<meta>` tag, so scripts loaded one after another. `index.html` now lists them as preload hints. Script tags, order and CSP are unchanged.
2. **Smaller ZIP boundaries.** `data/dfw-zcta-boundaries.compact.json` stores shared lines once and decodes to exactly the same coordinates as `dfw-zcta-boundaries.geojson`. If it fails, the page reads the original file.
3. **One download of the campus location file.** The Denton marker check used `no-store` and fetched the same file again.

## After editing

- Script tag or `?v=` changed in `index.html`: `node scripts/build-first-load-preloads.cjs`
- `dfw-zcta-boundaries.geojson` changed: `node scripts/build-zip-boundary-compact.cjs`

`tests/first-load-preloads.test.cjs` fails if either output is out of date.

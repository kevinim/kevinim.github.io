# Schools without a TEA grade

`missingRatingInfo` in `rating-context.js` gives the reason shown when a school has no A–F letter. The address panel, school list, school detail and saved-home cards all use it.

| Shown | When |
| --- | --- |
| 신설 | The campus is in `NEW_CAMPUSES_2026`: a district source shows it opened after fall 2025. |
| NR (미평가) | TEA lists the campus as Not Rated. |
| 미확인 | No TEA row was found and the reason is not known. |
| 확인 전 | The TEA file has not loaded. |

A missing TEA row alone never makes a school "new", and a district's own grade is never shown in place of a school's.

## Jim Bridges Middle School (043912048), checked 2026-12-23

- The Prosper ISD board approved its 2026–27 zone in November 2025: https://www.prosper-isd.net/article/2560387
- The district newsletter of 2026-09-08 reports the dedication on 2026-09-02: https://www.prosper-isd.net/article/3120181
- TEA rates a campus from the first year it reports fall enrollment, so its first rating is expected in 2027: https://tea.texas.gov/texas-schools/accountability/academic-accountability/performance-reporting/chapter-1-2026-accountability-overview.pdf

When TEA publishes a rating for it, remove the entry. A test fails if both exist.

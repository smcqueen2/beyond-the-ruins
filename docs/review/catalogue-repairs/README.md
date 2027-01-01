# Castle tour repairs compared with Ogmore

[Compare the grades](changes.md) · [Inspect all 50 tours](matrix.md) · [Evidence and interpretation](evidence.md) · [Full measurement table](measurements.csv) · [All paired stops](pairs.csv) · [Render and transfer costs](performance.csv)

The same [12 requirements](https://github.com/smcqueen2/beyond-the-ruins/blob/39b680ffa6d196b4d84ebea5c930216154081c5a/docs/realism/catalogue-review.md) and priority rules from [review #61](https://github.com/smcqueen2/beyond-the-ruins/pull/61) apply here. The baseline is `7375b5b`. Repairs start from `6055496`, including the intervening guide corrections and glazing work. The independently built visitor code is `1774449`. The review tools and fresh-link test bring the measured revision to `e0d9070` with identical visitor code.

## What changed for visitors

**The guided question determines the frame.** The phone needs enough of Chepstow's towers to compare their widths, of Harlech's deck to see the timber meet the stone, and of Kidwelly's upper wall to count three openings. At Holt, the Dee and the five towers have to fit together. In these matched crops from 412 × 763 CSS pixels the lower edge of the date control and the upper edge of the reader mark the usable area.

![Before and after, first reconstructed views at Chepstow, Harlech, Kidwelly and Holt](openings.webp)

In the original audit **15 of 25** outer thresholds were below the reader. In this run **all 25 clear the reader**. The smallest gap improved from −42.5 to +13.2 CSS pixels. This measures a single point at the front edge of the passage. It complements the separate inspection of the landmarks in the guide.

The review order changed from 21 High, 15 Medium and 13 Low to 49 Low, with Ogmore kept as the reference. The protocol groups both clean results and single local weaknesses in Low. **36 of the other 49 castles** received A for every inspected visual dimension. The remaining 13 have a single B. There are no C grades or confirmed blockers in the reviewed views.

| Remaining visual concern | Where to look |
| --- | --- |
| Framing | Skenfrith, the figure near the stair |
| Silhouette | Dinas Brân, the damaged window head, and Tretower, the lower ring |
| Masonry | Coity, the facing stones, and Holt, the red remnant |
| Ground and setting | Aberystwyth, Caernarfon, Carew, Dryslwyn and Llandovery |
| Light | Criccieth, Kidwelly and Pembroke |

### Changes by viewer

* In the 25 shared ward tours, each opening has its own framing limits. The same exterior projection applies across the era change. The desktop approach, flight lens and end of the entrance walk are preserved. The regression check uses 11 reader layouts, real passage centres, the edges of the two Chepstow drums and the deck joint at Harlech.
* In the 22 scene-based tours, 22 shots across 18 tours have subject bounds. The framing check exercises the introduction and first reconstruction in seven layouts for every tour. It preserves 187 existing compositions and adjusts 121. In Abergavenny, compare the towers on the ridge in the first desktop reconstruction. The modern gate approach stays in place.
* Coity keeps its west gate roof and threshold between the phone panels. Newcastle moves the return view beyond a customer at the bread stall. Ogmore retains its bridge view and explains why the river crossing looks unchanged in both eras.
* Direct links ending in `#gate` no longer open Settings over Candleston, Kenfig and White Castle. Both layouts were opened in fresh browser contexts. The gate action and B shortcut returned to their original states at the two movable gates. Candleston has no such mechanism. The six other matching names in the [bookmark inventory](bookmarks.json) are outside closed drawers.
* Llawhaden's guest-room camera could sweep through a side wall. Clearance at the closest sampled guided position changed from 0.158 m to 0.288 m. The new orbit centre and 0.60 m radius limit leave at least 0.173 m to the tested part bounds throughout a turn. This limit is local to that guided view.
* Existing stone, rock and vegetation shaders, distribution and lighting were adjusted. Examples include a seated break across six faces at Aberystwyth, an exposed window head at Dinas Brân, a bank at Carew and an upstream terrain seam at Candleston. The [source notes](evidence.md) distinguish the recorded features from illustrative surface work.

### Abergavenny and the desktop reader

The panel on a wide screen can obscure one half of a comparison. Abergavenny's reader now clears the western pair at the first reconstruction. Llansteffan's smaller arch and Oystermouth's left hollow can be seen in the present-day view without dismissing the guide.

![Desktop views before and after at Abergavenny, Llansteffan and Oystermouth](desktop.webp)

### What a later stop can reveal

The first revised build had already cleared the grass from Candleston's floor. With the reader open the cellar windows were still off to either side. A second light at Kidwelly showed that framing also hid the foot of the stair. These are matched crops from the intermediate and final phone views, showing the effect of the second camera adjustment alone. The [original desktop cellar sample](#planting) below shows the planting before removal.

![Intermediate and final framing of Candleston cellar windows and Kidwelly stair](details.webp)

<a id="planting"></a>

| Detail in the 3D view | Original | Revised |
| --- | --- | --- |
| Candleston, cellar floor | ![Tufts across the floor](details/candleston-before.jpg) | ![Clear floor](details/candleston-after.jpg) |
| Newcastle, reverse view through the ward | ![Customer near the lens](details/newcastle-before.jpg) | ![Path to the gateway](details/newcastle-after.jpg) |

## Performance and device checks

The median phone opening used **41 draw calls in both runs**. Median triangles rose from 658,323 to 673,354 (2.3%). Median resource transfer excluding the HTML rose from 11.97 to 11.98 MB. Desktop median triangles fell and the lightweight median was unchanged. Check Ewloe, Dryslwyn and Holt on slower devices because their phone openings saw the largest relative increases in triangles. The [run comparison](changes.md#work-at-the-opening-camera) records timings, but concurrent local captures cannot establish a change in sustained frame rate.

## How the result was checked

The run used local Edge 159.0.4402.78 on Intel HD Graphics 4600. The phone was emulated at 412 × 763 with 1.5 device scale and touch, desktop at 1280 × 800 with keyboard, and the lightweight viewer at 390 × 844. A separate run denied WebGL. The normal browser comparisons used reduced motion, with controls visible in the 200 opening captures. Canvas samples without the interface cover the full guide. All visits are local and generated assets come from the repository.

| Check | Evidence |
| --- | --- |
| Inventory and route coverage | 50 catalogue entries, 591 positions including introductions and 100 projected reference spans. |
| Era and controls | 541 same-stop pairs per full layout, 1,082 in total, plus 50 inside landings. The matrix includes visual observations on both dates and the next check for each castle. |
| Light and canvas | 100 changes of daylight and returns to the original setting. 2,664 sampled states across the three layouts. |
| Source and geometry | 59 source checks passed. For the scene-based tours 1,140 eye positions were checked against nearby surfaces with no flags below 0.12 m. The three standalone routes and shared ward approaches have dedicated tests. |
| Lightweight and WebGL disabled | All 50 lightweight tours compared both eras and returned. All 50 fallbacks offered reading or recovery access. |
| Repeatability | Clean Node 24 setup, check and production build passed. Publication files were compared against a fresh detached build. The partial rebuild lacked progress restoration on the 25 ward pages and used the earlier Llawhaden orbit. All 26 pages were replaced from the clean build and retested. All 1,721 staged files matched the independent build byte for byte. |

**Exceptions and limits.** The crossing at Ogmore again produced identical samples in both eras. The controls, selected state, draw calls and explanation were checked. The automated warning remains in the matrix. The first Coity desktop run missed an era at the carrier. Tretower's phone run timed out while changing eras at `angle`. Both were repeated with the original checks. The separate Ogmore tour test passed the nine chapters and keyboard checks, then failed its hall-to-flight replay image assertion on the original and revised standalone files. Both showed exactly 1,113 differing colour channels and peak difference 24. The replay tolerance is unchanged.

Ratings are AI-assisted visual judgements on the opening views and selected later stops. Automated measurements do not demonstrate that every stop is historically correct or visually clear. A human should confirm the comparisons, source interpretation and rights, particularly the remaining B grades. Physical phones, mobile Safari, sustained frame rates, outdoor legibility and comprehensive normal-motion, audio and free-flight behaviour remain unverified.

## Repeat the checks

Run from a clean checkout in Node 24. The [audit tooling](https://github.com/smcqueen2/beyond-the-ruins/tree/39b680ffa6d196b4d84ebea5c930216154081c5a/scripts/quality) is versioned in the separate review PR. To reproduce these results independently of its merge status, use a disposable checkout and bring in the pinned files. The small [fixture update](inventory-test.patch) replaces the previous three hardcoded phone exceptions with the midpoint of the new framing limits. It leaves the projected-span tolerance, thresholds, capture scripts and grading unchanged. Skip the import if the same tools and fixture are already present.

```sh
git fetch origin refs/pull/61/head
git restore --source=39b680ffa6d196b4d84ebea5c930216154081c5a --overlay --worktree -- scripts/quality/ docs/realism/catalogue-review.md
git apply docs/review/catalogue-repairs/inventory-test.patch
npm run setup
npm run check
npm run build
node scripts/quality/inventory-test.mjs
node scripts/quality/ratings-test.mjs
node scripts/quality/sources.mjs
node scripts/wards/root-light-test.mjs
node scripts/wards/gate-bookmarks-test.mjs
node scripts/quality/bookmarks.mjs
node scripts/quality/fallback.mjs
node scripts/quality/capture.mjs --desktop
node scripts/quality/capture.mjs --phone
node scripts/quality/capture.mjs --lite
```

Inspect any failure before repeating a case. The report checks the viewer HTML hash. If other scene or asset inputs change without changing the HTML, repeat the affected sites without `--resume`. Use a fresh output folder on a new revision. Keep warnings and explain them in the review. On the same revision, the saved assessment can be used to reproduce the table. For a new visual review, use `node scripts/quality/report.mjs --template` and fill out a new copy from the images.

```sh
node scripts/quality/report.mjs docs/review/catalogue-repairs/assessments.json
node scripts/quality/gallery.mjs
node scripts/quality/gallery-test.mjs
```

Given both complete output folders, create a portable comparison of all 400 original and current opening images. Use an unused filename. The offline viewer can switch between phone and desktop layouts and between the present and first reconstructed views. It shows Ogmore beside the selected castle and opens each capture at a larger size.

```sh
node scripts/quality/compare.mjs ../baseline/_build/quality _build/quality _build/Before-and-after.html
node scripts/quality/compare-test.mjs _build/Before-and-after.html
```

# How the 50 castle tours compare with Ogmore

1 January 2027 · [Visitor build at 7375b5b](https://github.com/smcqueen2/beyond-the-ruins/tree/7375b5b41f426b9e328d8ae9bbf2f2148dfb9a75) · AI-assisted inspection awaiting human review

[Every castle, priority and action](matrix.md) · [12 requirements and repeatable checks](../../realism/catalogue-review.md) · [Measurements](measurements.csv) · [Individual stops](pairs.csv) · [Review input](assessments.json)

The most common problem was **framing**. At Ogmore, the bridge, opening and broken outline remain legible with both phone panels in place. On several other tours a beautifully modelled feature is hidden just as the guide asks the visitor to look at it. Moving the camera, adjusting the lens or leaving more of the screen clear could improve these scenes without adding geometry.

| Priority | Tours | How to use it |
| --- | ---: | --- |
| High | 21 | 19 obstructed views or major defects, Aberystwyth for silhouette and setting, and Kenfig for a blocked direct link. Start here. |
| Medium | 15 | Check the named feature before editing. A local change to viewing angle or lighting may be enough. |
| Low | 13 | Retain the strongest views. Check the remaining detail at the next visit. |
| Reference | 1 | Keep Ogmore in every run, including checks on its own limitations. |

### How often each issue came up

These are judgements about the 49 other castles in the inspected views. A castle can have several concerns. Priority also accounts for whether the problem prevents a visitor from following the guide.

| Compared with Ogmore | Comparable | Local issue | Clear gap |
| --- | ---: | ---: | ---: |
| Framing | 5 | 20 | 24 |
| Silhouette | 38 | 8 | 3 |
| Masonry | 36 | 12 | 1 |
| Ground and setting | 31 | 12 | 6 |
| Lighting | 38 | 11 | 0 |

## What a visitor can see

**Ogmore** keeps the route in view. The two tall images at left show the present opening and first reconstruction on the phone. The two smaller images at right show the same sequence on desktop. Each strip below follows the guide order from the first comparable stop. Read down each column to compare eras.

![Ogmore’s bridge rails converge on the gate in both layouts](frames/ogmore.webp)

**Chepstow** asks which tower is wider. Desktop shows both. In the phone reconstruction, the outside edges fall beyond the screen. The era control works and the threshold geometry passes its tests. The comparison is still impossible from that view.

![The outer edges of the Chepstow towers are cropped in portrait](frames/chepstow.webp)

## A separate problem with direct links

Opening a fresh tour link ending in `#gate` selected the intended stop at **Candleston, Kenfig and White Castle**, but also opened Settings. It covered most of the view and text on the phone and part of the scene on desktop. The same stops were reachable in the normal tour. The [shared gate button](../../../scripts/wards/view.html#L306) inside Settings has the same ID as the stop. Preserve the public bookmark, give the control a separate ID and recheck the gate action, direct links and stop picker across all 25 shared tours.

![Settings covering the three tours, in the same order from left to right on phone and top to bottom on desktop](bookmarks.webp)

The [bookmark check](bookmarks.json) compared the guide keys of all 50 tours with their interface templates. Nine keys also belonged to page elements. Only three matched elements in a closed details panel. All six fresh loads of those three links reproduced the panel opening, so `node scripts/quality/bookmarks.mjs` returned a nonzero status. This targeted test does not exercise every possible deep link. The finding raises Kenfig’s priority while leaving its entrance assessment intact. The other two were already high priority.

## Suggested order of work

1. **Check the 25 shared gate approaches together.** On the 412 × 763 layout, 15 thresholds project under the first reconstructed reading panel. Three more have less than 3 CSS pixels to spare. Start with Harlech and White Castle for the crossing, Chepstow for width and Kidwelly for height. Check both the requested landmark and the way in. Rhuddlan demonstrates why simply seeing the threshold is insufficient. The upper windows are needed for a count. Keep well-composed openings such as Kenfig as controls.
2. **Review the other guided cameras individually.** The river bend disappears in portrait at Holt and Dryslwyn. The desktop reader covers the smaller entrance at Llansteffan, the left recess at Oystermouth and the pair of towers in [Abergavenny’s first reconstruction](frames/abergavenny.webp). Keep Abergavenny’s revised present-day approach. Its new issue is one stop later, at [A house on the ridge](../../../sites/abergavenny/guide.md#spur--a-house-on-the-ridge). Use both sizes before accepting a fix. Preserve deliberately high views such as Newport’s city panorama.
3. **Inspect masonry and terrain at source.** Look at the flat red base at Holt, the exposed rectangular ends under Dryslwyn, the square steps and horizon at Aberystwyth, and the cellar floor at Candleston. Compare each with the evidence linked in the matrix before deciding whether to alter fabric, placement or shading.
4. **Repeat the affected checks.** Revisit each repaired shot with and without panels, both eras and two lights. Recheck the surrounding stops, movement and fallback. Repeat the entire viewer family after a shared change. Compare costs against the original castle as well as Ogmore.

## What was tested

The same staged build served all 50 tours on loopback. This includes the merged Abergavenny gate changes and Newcastle buildings. [The subsequent guide update](https://github.com/smcqueen2/beyond-the-ruins/pull/59) arrived during the run. It changed guide material and text presentation. Keep that distinction in mind when comparing panel coverage on a newer build.

| Test | Observed result |
| --- | --- |
| Inventory | 22 scene-file tours, 25 shared ward tours and the three individual viewers at Coity, Newcastle and Ogmore. All 50 matched the catalogue and source records. |
| Standard views | Edge 159.0.4402.78 on Windows, Intel HD Graphics 4600 via ANGLE. Desktop 1280 × 800, keyboard. Emulated touch phone 412 × 763 at 1.5 scale. Reduced motion throughout. Captured both openings on each layout. |
| Route and eras | 50 introductions and 541 subsequent guided positions. Tested both eras at all 541 on both layouts. The 2,664 canvas samples include 2,164 paired frames, 50 inside landings and 450 opening, first reconstruction and return checks across three modes. |
| Daylight | 100 changes and returns at the openings. Mean absolute luminance changed by at least 14.63 on a 0–255 scale with a maximum residual of 0.03 on return. |
| Lightweight | All 50 completed an introduction, first reconstruction and return at 390 × 844 with `?lite=1`. Viewer support varies. This checks availability without claiming a particular reduction in work. |
| WebGL disabled | All 50 retained reading access. The 22 scene-file tours exposed 285 ordered sections. Another 27 offered a history route and two stills each. Ogmore provided its illustrated guide. |
| Clearance and routes | All 59 commands listed by `node scripts/quality/sources.mjs --list` passed individually, including one retry. See scope below. |
| Review viewer | Offline Edge at widths 1280 and 390, including keyboard, touch, zoom, filters and sorting. Verified the 200 opening captures, 1,082 pairs, grades and 12 requirements in each layout. |

**One stop needs interpretation.** At [Ogmore’s stepping stones](frames/ogmore.webp) both era samples had identical luminance on the 64 × 40 grid on both layouts. The controls changed state and the viewer drew the scene. The camera looks towards the river. Keep the flag in the results and consider telling visitors why this view stays the same. It was the only pair below the alert threshold.

The source suites covered the following areas.

- The 22 scene generators reproduced their checked output. For both layouts and eras the added eye check sampled 1,140 positions against original mesh parts and terrain. No sample was within 0.12 m. The closest was 0.158 m at Llawhaden’s reconstructed `guests` stop in portrait. Inspect the hearth in motion before accepting this clearance. Added dressing, residents and continuous movement are outside that test.
- The 25 ward tours passed 226 transitions, including 198 continuous tracks and 28 intentional fades. Other checks covered the 25 entrance approaches, 6,858 sightlines and 40 bridge runs. The entrance batch reached its 150-second limit. The same command passed separately.
- The individual tests covered Coity’s 11 reversible moves, Newcastle’s seven moves in both directions at four sizes and Ogmore’s seven forward and reverse legs. See [the exact command list](../../../scripts/quality/sources.mjs) for additional site and material tests. Site-specific tests have different coverage.

## Reproduce or challenge a finding

Follow [the run instructions](../../realism/catalogue-review.md#repeat-the-run). The original checks used Node 24.22.3. `npm run setup`, `npm run check`, `npm run build`, the inventory and rating tests, report generation and gallery checks completed. The build and Node emitted existing module and map warnings. Capture intentionally reports a nonzero status for the similar Ogmore views. Initial phone taps at Coity, Kidwelly, Montgomery, Raglan and Swansea exceeded the short automation timeout. Each completed on retry with more time allowed. These are functional observations. A loaded machine and instrumented renderer prevent a valid speed comparison.

Use a fresh review input for a changed build. With matching visitor sources, the archived [ratings and explanations](assessments.json) can be applied to a repeat capture with `node scripts/quality/report.mjs docs/review/catalogue/assessments.json`. Then run `node scripts/quality/gallery.mjs` and `node scripts/quality/gallery-test.mjs`. Open `_build/Castle-comparison.html` locally. Use **Guide** for the requirements, **Filter** for a priority or concern, and the expandable pairs to inspect an individual stop. The larger full-screen opening images retain the panels. The later pairs are small canvas samples.

Only the opening and selected problem views received detailed visual inspection. Every guided pair had automated checks. A small sample can miss an obscured prompt, a lighting flaw, a person crossing the camera or a bad transition. Human review is still required for visual acceptance, historical interpretation, rights and physical-device behaviour. Recheck Safari, normal motion, audio and narration, free flight, captions and controls on real hardware. No visitor code, model or published page changed in this audit.

## Sources and rights

The images are resized WebP comparisons and JPEG samples of Beyond the Ruins contributors’ local renders. The [matrix](matrix.md) links each site’s evidence. The run matched guide positions, confidence metadata and local source records. It did not independently reverify every historical claim against original documents. For the Abergavenny comparison see the [tower and gate evidence](../../../sites/abergavenny/README.md) and [guide](../../../sites/abergavenny/guide.md). No new historical claim, third-party asset, recording or external service was introduced.

AI assisted with the tools, capture review, grades and suggested actions. See the [content licence](../../../LICENSE-CONTENT.md) for CC BY-SA 4.0 scope, [MIT licence](../../../LICENSE) for code, [rights register](../../rights.json), [rights guidance](../../rights.md) and [Ogmore asset credits](../../../castles/ogmore/threejs/assets/credits.json). Third-party material retains its own terms.

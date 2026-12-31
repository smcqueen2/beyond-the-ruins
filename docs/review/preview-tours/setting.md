# Reading the landscape

Look across the water at Carew. The dark strip of wet ground follows the foot of the bank. The reflection should stay under the windows when you turn the view. At Dolbadarn, look past the tower to the lake and the opposite slope. At Ewloe, follow the trees down into the hollow and back up the far bank.

## Matched reconstructions

These pairs use the same model, era, camera and exposure on each side. **Before** uses the shared preview renderer. **After** enables the full tour environment, raking light and architectural finishes together. Neither view includes the reader or household. The comparison shows their combined visual effect.

| View | Before | After |
| --- | --- | --- |
| [Dolbadarn](../../../sites/dolbadarn/README.md) · `pass` | [![Mist obscures the side of the valley](setting/dolbadarn-pass-desktop-before.webp)](setting/dolbadarn-pass-desktop-before.webp) | [![Lake, tower and opposite ridge in raking light](setting/dolbadarn-pass-desktop-after.webp)](setting/dolbadarn-pass-desktop-after.webp) |
| [Carew](../../../sites/carew/README.md) · `millpond` | [![The north range and grassy bank](setting/carew-millpond-desktop-before.webp)](setting/carew-millpond-desktop-before.webp) | [![The north windows reflected below the shingle](setting/carew-millpond-desktop-after.webp)](setting/carew-millpond-desktop-after.webp) |
| [Ewloe](../../../sites/ewloe/README.md) · `hollow` | [![The towers against the far slope](setting/ewloe-hollow-desktop-before.webp)](setting/ewloe-hollow-desktop-before.webp) | [![Branching tree crowns follow the far bank](setting/ewloe-hollow-desktop-after.webp)](setting/ewloe-hollow-desktop-after.webp) |

Compare the narrower view of Dolbadarn on an emulated phone [before](setting/dolbadarn-pass-phone-before.webp) and [after](setting/dolbadarn-pass-phone-after.webp). Smaller textures, fewer trees and grass blades and a smaller reflected view limit the extra work on mobile.

## What the evidence supports

All 21 retain the supplied terrain samples and water levels. Five have [generalised modern LiDAR](../../../scripts/reconstructions/relief/README.md) in their outer slopes. Three more have hand-built outer slopes. On the other 13 the viewer adds rolling ground beyond the edge of the model to meet the horizon. These extensions, tree groups, exposed rock, track wear, shingle, rushes, waves and sunlight are **speculative**. The same landscape appears in both periods except where the model specifies a change.

The links lead to the site's evidence and modelling notes. Confidence applies to the feature named in each row. The last column identifies what to treat cautiously in the image.

| Castle and evidence | Documented or inferred feature | Interpretive limit |
| --- | --- | --- |
| [Abergavenny](../../../sites/abergavenny/README.md) · Cadw MM056 | Documented spur above the Usk and Gavenny | The Usk is compressed. |
| [Aberystwyth](../../../sites/aberystwyth/README.md) · Hughes 1904, pp. 318–320, fig. 1 | Documented rock below the northern wall | The coast and shore ledges are simplified. |
| [Beaumaris](../../../sites/beaumaris/README.md) · Cadw AN001 and 5574 | Documented dock and water defences | The approach channel and level are uncertain. |
| [Caernarfon](../../../sites/caernarfon/README.md) · Cadw 3814 and CN079 | Documented river front | The landing and shore positions are approximate. |
| [Caerphilly](../../../sites/caerphilly/README.md) · Cadw 13539 and Archaeology Wales 2098 | Documented lake defences | Later landscaping complicates the bank line. |
| [Carew](../../../sites/carew/README.md) · RCAHMW 301206 | Documented mill and grounds | The terraces, planting and pond level are illustrative. |
| [Conwy](../../../sites/conwy/README.md) · Cadw CN004 and 3250 | Documented river entrance | The modern bridges are omitted. |
| [Dinas Brân](../../../sites/dinas-bran/README.md) · Cadw DE021 and King 1974 | Documented summit, inferred ditch profile | The distant hills are scenery. |
| [Dolbadarn](../../../sites/dolbadarn/README.md) · Cadw CN066 | Documented crag, inferred valley slopes | Modern relief includes later changes. Lake margins are approximate. |
| [Dryslwyn](../../../sites/dryslwyn/README.md) · Caple §1.2, fig. 1.2 | Inferred ridge and township layout | The course of the Tywi and terraces are illustrative. |
| [Ewloe](../../../sites/ewloe/README.md) · Cadw FL002 | Documented wooded hollow | The extra canopy on the far bank suggests woodland density. |
| [Holt](../../../sites/holt/README.md) · Cadw DE106 and Turner 2021 | Inferred approach by water | The channel, park and later quarry are approximate. |
| [Llandovery](../../../sites/llandovery/README.md) · Cadw 10965 and RCAHMW 92751 | Documented outcrop, inferred enclosure banks | The ditch continuation is uncertain. |
| [Llansteffan](../../../sites/llansteffan/README.md) · Cadw overview and Guilbert 1976, p. 186 | Documented defended headland | The terraces and tidal channels are estimates. |
| [Llawhaden](../../../sites/llawhaden/README.md) · Cadw PE024 and Murphy 2021, pp. 1–3 | Documented position on the crest | The horizon and settlement are approximate. |
| [Loughor](../../../sites/loughor/README.md) · Cadw overview | Documented tidal crossing | The shoreline and distant slopes are compressed. |
| [Newcastle Emlyn](../../../sites/newcastle-emlyn/README.md) · RCAHMW 92783 | Documented bend in the Teifi | The bend, bank shapes and waterside buildings are simplified. |
| [Oystermouth](../../../sites/oystermouth/README.md) · GGAT 2009, pp. 7–9 | Inferred approach above Castle Green | Terrain round the bay uses modified modern relief. |
| [Pembroke](../../../sites/pembroke/README.md) · Cadw 6314 and Meek and Ludlow 2018, fig. 2 | Documented cavern and cliff | The tidal margin and skyline are estimates. |
| [Tretower](../../../sites/tretower/README.md) · Cadw BR014 | Documented mound and lower ward | The water, bridge gradient and field boundaries are uncertain. |
| [Weobley](../../../sites/weobley/README.md) · Heneb Gower 020 | Documented scarp overlooking the marsh | The creeks are invented within the compressed setting. |

## Repeat the checks

Run from the project root with Node.js 24 after setup.

```sh
node scripts/heritage/environment-test.mjs
node scripts/heritage/meadow-test.mjs
node scripts/heritage/detail-review.mjs setting
```

The [capture script](../../../scripts/heritage/detail-review.mjs) replaces these eight WebPs. It takes the exact eye and target from the named stop in each site's `scene.json`. Vertical field of view is 48° at 1280 × 800 and 80° at 390 × 844. Exposure starts at 1.1. Both cameras are centred, with reduced motion and water time fixed at zero.

## Local results

Edge 159.0.4402.78 rendered each pair on a fresh page. The figures below show the change from preview to full tour. Draw calls and triangles count the final colour pass only. Capture time includes loading, shader compilation and WebP export, with other work running on the machine. Use these single samples to budget a review run. Phone timings are desktop emulation.

| Camera | Draw calls | Triangles | Capture time |
| --- | --- | --- | --- |
| Dolbadarn desktop | 36 → 39 | 391,183 → 471,988 | 14.5 → 30.6 s |
| Carew desktop | 48 → 50 | 278,387 → 414,760 | 7.8 → 16.8 s |
| Ewloe desktop | 31 → 33 | 279,224 → 395,810 | 4.8 → 20.9 s |
| Dolbadarn phone | 36 → 38 | 307,917 → 341,616 | 9.5 → 30.5 s |

The terrain, meadow and lighting checks passed on Node 24.22.3. I inspected the opening and first two stops for all 21 settings in Edge at 832 × 468. At Ewloe a tree shadow ended abruptly across the grass. Fading the outer edge of the shadow map on the ground removed the cut. At both Ewloe and Dolbadarn, switching from raking light to high sun, overcast and back to raking light returned the same fixed frame byte for byte.

Eight models taper to zero near the edge of the grid. The [backdrop](../../../scripts/heritage/horizon.mjs) now follows the last full contour beyond that edge. Scattered trees break up the longest straight banks at seven of them. Dinas Brân keeps its open summit. I checked each of the 21 settings at its first stop and from high above the south side with only ground, water and trees visible. I recaptured the full Ewloe view in a fresh browser session. The wooded slope now covers the abrupt corner at the top left.

I also stepped from the introduction to the first stop with Enter in the full viewer at Dolbadarn, Carew and Ewloe. The checks used reduced motion at 1280 × 800 and emulated touch at 390 × 844.

## Review limits and credits

The shadows beyond the castle soften into fixed canopy shade. High free-flight views can still expose some straight banks and water margins. A device without floating-point render targets uses sky reflections. The lightweight viewer omits the detailed surfaces, planting and reflective pass.

These are local renders of the project's [CC BY-SA 4.0](../../../LICENSE-CONTENT.md) interpretations. They use [Ogmore's Poly Haven material and sky maps](../../../castles/ogmore/threejs/assets/credits.json), resized and recompressed under [CC0](https://polyhaven.com/license). Dolbadarn contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) from Welsh Government and Natural Resources Wales via [DataMapWales](https://datamap.gov.wales/maps/lidar-data-download/).

OpenAI Codex assisted with the renderer, image checks and this review. A human should inspect the historical interpretation, rights and visual quality on a real phone.

## Pembroke · The Wogan

Both captures show the full tour around 1310 from the same water-level camera at 1280 × 800. Look at the ledges above the doorway and the two outer slits in the upper row. The [revised cliff](../../../scripts/reconstructions/pembroke.mjs) exposes both slits. The individual beds and wet margin are illustrative. The [date of the wall across the cave](../../../sites/pembroke/README.md#reading-the-model) remains uncertain.

| Earlier cliff | Revised cliff |
| --- | --- |
| [![Upright columns partly conceal the outer slits](setting/pembroke-wogan-desktop-before.webp)](setting/pembroke-wogan-desktop-before.webp) | [![Overlapping limestone ledges frame all eight slits](setting/pembroke-wogan-desktop-after.webp)](setting/pembroke-wogan-desktop-after.webp) |

The [full renderer](../../../scripts/heritage/wogan.js) cuts facets into 64 pieces without extending their profiles. The lightweight viewer keeps the same ledges with straight edges. The facets alone added 12,382 triangles and no draw calls to the final colour pass. All 87 rock pieces remained connected. I checked both periods at desktop and emulated phone sizes (390 × 844). All eight slits, the paired lights and the arch stayed in view.

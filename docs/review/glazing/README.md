# Glass in the castle tours

At Coity, stop 10 looked straight through the reconstructed chapel window to the floor. The new view keeps the stone division and fills the two lights with small panes held by lead strips. Switch to **Present day** at the same stop to see the open ruin.

The review covered all 50 castle tours. We added glazing to 36 reconstructions and kept the other 14 as they were. The choice follows the room, the period and what is already modelled. In some earlier chambers the only glass sits above a horizontal bar. Shutters still close the lower opening. In chapels and later high-status rooms more of the window can be glazed. Arrow loops, doors, vents and putlog holes remain open.

## Matched views

Each pair uses the same camera, light and viewport in Edge with reduced motion. Phone views use touch emulation. Open either image for the full frame.

| Stop | Desktop before and after | Phone before and after | What to look for |
| --- | --- | --- | --- |
| Coity · Two roof lines | [Before](coity-desktop-before.webp) · [After](coity-desktop-after.webp) | [Before](coity-phone-before.webp) · [After](coity-phone-after.webp) | The stone mullion remains visible. Glass softens the view of the chapel floor. |
| Dryslwyn · Three lights over the valley | [Before](dryslwyn-desktop-before.webp) · [After](dryslwyn-desktop-after.webp) | [Before](dryslwyn-phone-before.webp) · [After](dryslwyn-phone-after.webp) | Check the fit of the leadwork inside each arch from the altar end. |
| Harlech · Gatehouse stairs | [Before](harlech-desktop-before.webp) · [After](harlech-desktop-after.webp) | [Before](harlech-phone-before.webp) · [After](harlech-phone-after.webp) | The six arched heads above the closed boards catch the sky. The stair door stays clear. |
| Ogmore · Keep windows | [Before](ogmore-desktop-before.webp) · [After](ogmore-desktop-after.webp) | [Before](ogmore-phone-before.webp) · [After](ogmore-phone-after.webp) | Look above the open shutters of the first-floor pair. [Oblique view](ogmore-oblique-after.webp) |

Desktop captures are 1280 × 800, except Ogmore at 1280 × 720. Phone captures are 570 × 1280. All images are renders of the 3D models.

In the present-day comparisons the original and revised frames matched pixel for pixel at Dryslwyn and Harlech and on the Coity phone view. At Coity on desktop, nine of 1,024,000 pixels differed, one by more than six levels on an eight-bit colour channel. The present-day opening remained clear. The reconstructed Coity window changed about 6,000 pixels on the emulated phone.

## Evidence and scope

| Models | Changed | Decisions and sources |
| --- | ---: | --- |
| Coity | 1 of 1 | [Chapel, hall, keep, annexe and gate chambers](../../../castles/coity/evidence/README.md#reconstructed-windows--c-1500). Sixteen openings share one inferred layer. Try both roof pitches, the three lighting settings and **Highlight inferred details**. |
| Ogmore and Newcastle | 1 of 2 | [Two glazed heads at Ogmore and the case for shutters at Newcastle](ogmore-newcastle.md). |
| Shared Welsh tours | 17 of 25 | [Room choices and comparisons for every site](wards.md). These fittings share the section cut and restoration controls. |
| Individual site studies | 17 of 22 | [Panel counts and sources for each model](heritage.md). Some panels only complete the head of an existing glazed opening. Oystermouth retains its distinctive chapel colours. |

The surviving masonry often tells us more about the window than its glass. The pale tint, proportions of the diamond panes, reflections and exact distribution are illustrative. No new heraldry or religious scenes have been inferred. The glass uses the existing environment and procedural materials. The baked lighting does not simulate light projected onto floors through individual panes. Some panes on adjoining ranges are obscured. A human should review the historical interpretation and appearance, especially on a physical phone.

## Reproduce the checks

Use Node 24 at the project root. The opening tests cover selected positive and negative rays, dimensions, era visibility and the two separate treatments at Oystermouth. Run the full build before the browser checks.

```sh
npm run setup
npm run check
npm run build
node scripts/glazing-browser-test.mjs --phone --smoke
node scripts/glazing-browser-test.mjs --phone --smoke --lite
node scripts/glazing-browser-test.mjs --capture coity dryslwyn harlech
node scripts/glazing-browser-test.mjs --capture --phone coity dryslwyn harlech
```

The smoke pass opens a restored stop at 360 × 640. The capture pass switches eras with Enter or touch, checks WebGL and the console, and saves PNGs in `_build/glazing`. For baseline captures set `REVIEW_PAGES` to the earlier build's pages directory and `REVIEW_LABEL` to `before`. Ogmore's separate camera references are in its [review notes](ogmore-newcastle.md).

Codex assisted with the audit, evidence checks, modelling, tests and visual comparisons. The screenshots use the project's existing assets and credits. No new third-party images, textures, recordings, libraries or services were added.

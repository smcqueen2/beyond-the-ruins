# Newport Castle between the bridges

The visit opens above Newport Bridge. Find the three towers, the railway and the cars circling Old Green. Select **Step beyond the ruins** to descend to the Usk as the castle returns. The first numbered stop keeps its original bookmark, `#usk`.

| First view | Desktop · 1440 × 900 | Emulated touch · 390 × 844 |
| --- | --- | --- |
| Previous viewer at `875a2d0` | [![Previous first stop on desktop](1440-before.webp)](1440-before.webp) | [![Previous first stop on phone](390-before.webp)](390-before.webp) |
| Introduction before the city at `a9187c0` | [![Previous water gate view](1440-river-entrance.webp)](1440-river-entrance.webp) | [![Previous water gate on phone](390-river-entrance.webp)](390-river-entrance.webp) |
| Newport today | [![The castle and Old Green](1440-entrance.webp)](1440-entrance.webp) | [![The castle and Old Green on phone](390-entrance.webp)](390-entrance.webp) |
| Stop 1 today | [![View from the Usk today](1440-usk-present.webp)](1440-usk-present.webp) | [![Room between the bridges on phone](390-usk-present.webp)](390-usk-present.webp) |
| Stop 1 around 1450 | [![Restored riverfront on desktop](1440-usk.webp)](1440-usk.webp) | [![Restored riverfront on phone](390-usk.webp)](390-usk.webp) |
| Stop 13 today | [![Newport Bridge and the railway](1440-bridges.webp)](1440-bridges.webp) | [![The two bridges on phone](390-bridges.webp)](390-bridges.webp) |

## Inspect the tour

- Play the scene and pause it again. The cars and bus should move clockwise and stop with the river. With reduced motion selected, they should start still. Expand the introduction and follow the links to the evidence.
- Switch stop 2 to **Present day**. Find the A4042 under the roundabout, the footway across it and the two bridges beside the towers. Compare where the landward walls and moat stood. At stop 4, check the sightline to the north tower beside the railway.
- Check the [plan and all stops](1440-stops.webp). Compare the [two eras at all 13 stops](../../realism/welsh-castles/newport/README.md) at both sizes.
- At stop 8, select **Lower tide**, then **Dock boat**. Watch the hull clear the arch. Use **Cast off** and **Raise tide** to repeat at high water.
- Open the kitchen visit. Check the figure's feet and the oven, switch to the present day, then return. Use **Free flight** to look behind the camera. The era switch belongs to the guided tour.
- Rotate an emulated phone to 844 × 390. Compare the [original introduction](844-river-entrance.webp) with [the new view](844-entrance.webp), [the riverfront](844-usk-present.webp), [the two bridges](844-bridges.webp) and [the kitchen](844-kitchen.webp).

| Detail | Desktop | Emulated phone |
| --- | --- | --- |
| Boat outside, high water | [![Boat outside the arch](1440-river.webp)](1440-river.webp) | [![Boat outside on phone](390-river.webp)](390-river.webp) |
| Boat inside, lower water | [![Boat under the tower](1440-berth.webp)](1440-berth.webp) | [![Boat inside on phone](390-berth.webp)](390-berth.webp) |
| Imagined kitchen visit | [![Kitchen on desktop](1440-kitchen.webp)](1440-kitchen.webp) | [![Kitchen on phone](390-kitchen.webp)](390-kitchen.webp) |

## Reproduce the review

Use Node.js 24 and Edge. Run the preview in a separate terminal and follow its local link to `/sites/newport/Explore.html`.

```sh
npm run setup
npm run site:preview -- newport
```

The first browser check uses the isolated preview. The paired frames use the complete publication build. The last command refreshes Newport's tracked comparison plates.

```sh
node scripts/heritage/newport/review.mjs preview-newport
node scripts/reconstructions/newport.mjs --check
npm run build
node scripts/reconstructions/review.mjs newport
node scripts/reconstructions/compare/plates.mjs newport
```

The screenshots show the local viewer in Edge with reduced motion. Touch and phone sizes are emulated. A real phone, voice quality and the historical interpretation still need human review. Listen uses a local voice where available and offers timed reading.

See the [evidence, uncertainties and credits](../../../sites/newport/README.md#newport-between-the-bridges). Modern streets and buildings are illustrative, particularly the more distant blocks. The household visits, boat movement and water levels illustrate possibilities. OpenAI Codex assisted with modelling, implementation, testing and review. Original creative work is [CC BY-SA 4.0](../../../LICENSE-CONTENT.md). The [surface credits](../../../castles/ogmore/threejs/assets/credits.json) and [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) apply to the reused assets.

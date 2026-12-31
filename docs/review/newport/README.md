# Newport Castle from the Usk

The visit opens beside the surviving water gate. Select **Step beyond the ruins** to pull back across the river and see the three towers around 1450. The first stop keeps its original bookmark, `#usk`.

| First view | Desktop · 1440 × 900 | Emulated touch · 390 × 844 |
| --- | --- | --- |
| Previous viewer at `875a2d0` | [![Previous first stop on desktop](1440-before.webp)](1440-before.webp) | [![Previous first stop on phone](390-before.webp)](390-before.webp) |
| New introduction | [![Water gate today on desktop](1440-entrance.webp)](1440-entrance.webp) | [![Water gate today on phone](390-entrance.webp)](390-entrance.webp) |
| Same first stop in the new viewer | [![Restored riverfront on desktop](1440-usk.webp)](1440-usk.webp) | [![Restored riverfront on phone](390-usk.webp)](390-usk.webp) |

## Inspect the tour

- Check the [plan and all stops](1440-stops.webp). Compare the [two eras at all 13 stops](../../realism/welsh-castles/newport/README.md) at both sizes.
- At stop 8, select **Lower tide**, then **Dock boat**. Watch the hull clear the arch. Use **Cast off** and **Raise tide** to repeat at high water.
- Open the kitchen visit. Check the figure's feet and the oven, switch to the present day, then return. Use **Free flight** to look behind the camera. The era switch belongs to the guided tour.
- Rotate an emulated phone to 844 × 390. Check the [introduction](844-entrance.webp) and the [kitchen](844-kitchen.webp). Try the guide with motion paused and with the browser set to reduce motion.

| Detail | Desktop | Emulated phone |
| --- | --- | --- |
| Boat outside, high water | [![Boat outside the arch](1440-river.webp)](1440-river.webp) | [![Boat outside on phone](390-river.webp)](390-river.webp) |
| Boat inside, lower water | [![Boat under the tower](1440-berth.webp)](1440-berth.webp) | [![Boat inside on phone](390-berth.webp)](390-berth.webp) |
| Imagined kitchen visit | [![Kitchen on desktop](1440-kitchen.webp)](1440-kitchen.webp) | [![Kitchen on phone](390-kitchen.webp)](390-kitchen.webp) |

## Finish the tour

Open `/sites/newport/Explore.html#crossing` and select **Finish tour**. **Back to homepage** returns to **Explore the collection**. Try **Free flight** to stay at the crossing or **Take the tour again** to return to the water gate.

| View | Before · `a9187c0` | After |
| --- | --- | --- |
| Emulated touch · 390 × 844 | [Phone before](390-finish-before.webp) | [Phone after](390-finish.webp) |
| Keyboard · 1440 × 900 | [Desktop before](1440-finish-before.webp) | [Desktop after](1440-finish.webp) |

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

See the [evidence, uncertainties and credits](../../../sites/newport/README.md). The present-day model omits the city. The household visits, boat movement and water levels illustrate possibilities. OpenAI Codex assisted with modelling, implementation, testing and review. Original creative work is [CC BY-SA 4.0](../../../LICENSE-CONTENT.md). The [surface credits](../../../castles/ogmore/threejs/assets/credits.json) and [character notices](../../../castles/ogmore/threejs/WATCHMAN-LICENSE.txt) apply to the reused assets.

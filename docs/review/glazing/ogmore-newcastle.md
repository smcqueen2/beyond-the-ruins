# Ogmore and Newcastle

## Ogmore around 1280

**Documented.** [Cadw 21793, Exterior](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793) records two windows beside the first-floor fireplace on the keep’s south-west wall. One has a trefoiled head and the smaller lancet has a round head. [Radford’s guide, p. 5](https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=5) describes the narrow openings into the principal room. Neither source establishes the glazing.

**Inferred.** Two small leaded panels fit above the horizontal timber rails in the [reconstructed keep](../../../castles/ogmore/threejs/src/architecture.js). The shutters below could close while admitting light overhead. [Cadw’s Chepstow notes, pp. 3–4](https://cadw.gov.wales/sites/default/files/2019-05/Chepstowteachersnotes_EN.pdf#page=4) describe this arrangement for three more elaborate first-floor windows in the great tower. At [Old Soar Manor, c. 1290](https://www.english-heritage.org.uk/visit/places/old-soar-manor/history/), the private chamber also combined glazing and shutters. These comparisons support one possible treatment of the heated room.

**Speculative.** The precise height of the glass, its tint and the diamond pattern are illustrative. The model retains its simpler pair of round arches. The surviving evidence gives less control over the upper storey, the other elevations and the room above the gate. We left those lights, the arrow slits, the cellar openings and the shuttered ranges alone. [Radford, p. 7](https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=7) even questions whether the small surviving hall windows originally lit a cellar. The possible chapel in the outer ward belongs to a later period.

## Newcastle around 1190

**Documented.** [Cadw GM063, Description](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=4354) dates the south tower’s domestic windows to the late sixteenth century. The large window belongs in the present-day ruin, where the opening remains empty. The [west tower survey, drawing g](https://medievalheritage.eu/en/main-page/heritage/wales/bridgend-newcastle-castle/) shows a splayed slit.

**Speculative.** Keep the west slit and the [narrow reconstructed south opening](../../../castles/newcastle/threejs/src/architecture.js) clear. The [possible timber hall](../../../castles/newcastle/evidence/README.md#interpreting-the-courtyard) has two shuttered openings and high smoke vents. No glazing is established there. Even the original lower hall of a royal castle could have shutters alone, as at [Orford, English Heritage teachers’ kit, p. 31](https://www.english-heritage.org.uk/siteassets/home/visit/places-to-visit/orford-castle/schools/accordion/orford-castle-teachers-kit-2023.pdf#page=31). The boarded northern building has a doorway and no window to glaze. No changes to either era.

## Ogmore review

| Matched camera | Before | After |
| --- | --- | --- |
| Keep windows, afternoon · 1280 × 720 · `#fixed-keep` | [Desktop](ogmore-desktop-before.webp) | [Desktop](ogmore-desktop-after.webp) |
| Keep windows, afternoon · 570 × 1280 · `?play=0&lite=1#keep` | [Phone](ogmore-phone-before.webp) | [Phone](ogmore-phone-after.webp) |
| Lime joints, overcast · 1280 × 720 · `#fixed-joints` | [Oblique](ogmore-oblique-before.webp) | [Oblique](ogmore-oblique-after.webp) |

The images show the viewer canvas in Edge 159 on Intel HD Graphics 4600, with reduced motion and baked lighting. The phone used touch emulation. The two heads add one draw call and 20 triangles. The present-day keep view matched the original frame pixel for pixel. The fittings receive live shadows without changing the static illumination maps.

Run `node castles/ogmore/threejs/tools/glazing-test.mjs` from the project root to check the glass behind the iron bars, the clear lower openings and the limits of the arches. In the tour, open **The keep windows** at the drawbridge to inspect the comparison with Chepstow. AI assisted the research, code and checks. No third-party images were copied. Physical phone and human review remain outstanding.

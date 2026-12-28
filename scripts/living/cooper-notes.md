# The cooper’s yard

These are three imagined demonstrations of coopering. The people, placement, vessels, tools and repair steps are interpretations. The dimensions serve the poses in the viewer. They do not establish a workshop at any of these positions.

| Site | What to look for | Evidence and limits |
| --- | --- | --- |
| Castell y Bere | The worker taps an iron hoop onto an open pail. Two taller wooden ears carry a lowered wire handle, leaving the rim accessible. The boards inside are visible from above. | [The site evidence](../../castles/castell-y-bere/evidence/README.md) cites the Royal Commission’s record DI2010_2008 of a reconstructed bucket. The paired hoops, stave construction and handle inform this illustration. The date of use, precise fittings and activity in the court are uncertain. |
| Montgomery | A low cradle takes the weight of a cask. Look down for the scribed line on its head, then across to a second set of staves held in a partial circle. | [The middle ward and household court entries](../../castles/montgomery/evidence/README.md) discuss service buildings and the plan’s brewhouse in the inner court. The cask and its proposed journey are imagined. |
| Cilgerran | The cooper works on a battened lid. Rope grips hang at both ends of the carrier. Two fish rest on a separate tray beside the tools. | [The kitchen and hall entry](../../castles/cilgerran/evidence/README.md) identifies the proposed service area and uncertainty about how the buildings were used together. The carrier and fish extend the invented delivery. Their shapes and colours imply no specific local catch. |

## Implementation and review

[The vessels](cooper-vessel.js) use separate crowned stave surfaces, narrow bevels, profiled bands, overlapping iron ends and rivets. [The station](cooper.js) builds the supports, hand tools, curled shavings, linen and soft contact shadows. A low cradle or trestle sets each workpiece at the cooper’s striking height. The surface remains fixed during the demonstration. The actor and impact effects use the [shared work point and clock](guilds.mjs).

Run `node scripts/living/cooper-test.mjs` from the project root with Node 24. The checks exercise both levels of detail, textured and untextured construction, deterministic placement, bounds, local floor contacts and the tool point. Rays from each site’s two camera positions check clearance through the furniture. The test also samples the distance costume’s hands and tools through a complete gesture against conservative boxes around the pail ears. These checks do not cover every triangle of the moving worker or the surrounding castle.

Review both the workshop view and `#daily-mallet` at each site on desktop and phone. Watch the drift meet the lip or head at each blow. Check the gap between the worker’s legs and the timber supports, the grip on the mallet, the shavings on sloping ground and the shadows below the stock. Pause and change views in each detail mode. A human reviewer should check the result and the historical interpretation.

## Assets and rights

Codex assisted the procedural geometry, tests and review. The implementation reuses [the local workshop](trade-workshop.js), the host’s existing timber maps and [the fishmonger’s parametric fish](trade-fish.js). Each station uses two opaque batches and one contact-shadow draw. The compact mode reduces subdivision and omits fine tool lines. No outside assets, photographs, recordings or new dependencies are included. Existing media credits remain in force. Eligible original work follows the project’s [code](../../LICENSE) and [content](../../LICENSE-CONTENT.md) licences.

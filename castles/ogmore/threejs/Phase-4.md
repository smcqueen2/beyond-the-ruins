# Ogmore around 1280 · Phase 4 revision

[Compare the two builds](Review.html) · [Watch the fixed-camera film](review/river.mp4) · [Open the viewer](Ogmore.html)

## Follow the current

In [Along the current](Ogmore.html#flow), look from the right of the image through the gaps to the left. In [Stone wakes](Ogmore.html#wakes), the water travels towards the camera. The first two shots of the 15-second film hold those views for five and four seconds. The final two show the reflected keep and the new banner. The [moving camera](Ogmore.html#current) retains the earlier glide.

The direction follows the channel from behind the castle towards the front and the confluence. The earlier shader moved short ripples in broadly the right direction but the overlapping samples made it hard to follow a particular feature. The revised shader carries patches of foam, fine threads and wider ripples along the bend. It adds motion between the treads and reduces it in the lee of each stone. Pausing still allows orbiting the model.

[Cadw describes a tidal river](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en). This scene depicts a downstream stage. The velocity is an artistic setting. It does not model tidal reversal, discharge or historical water levels.

The [motion check](reports/current.json) tracks surface detail in fixed overhead views on both sides of the crossing. It removes stationary detail by differencing images, then searches for the best matching displacement over 0.375 seconds. In all six pairs the strongest match shifted west and south, approximately 0.95 to 1.02 model metres per second. The [original build](reports/old-current.json) peaked at zero displacement on the same test. That result measures how easy it is to follow the pattern. It does not measure the actual river.

## Outer enclosure

The [Department of the Environment guide to Ogmore](https://casgliadywerin.cymru/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf) describes the connection of the stone walls and timber palisade. I found no site-specific description of which side carried the supports. The interpretation here places the framing on the [yard side](Ogmore.html#inside) and leaves the [outside face](Ogmore.html#outside) clear. The [geometry check](reports/enclosure.json) verifies all 59 posts, 98 rails and 39 diagonal braces. The [crossing and wing walls](reports/site.json) and [bridge landing](reports/landing.json) retain their Phase 4 positions.

## Whose arms?

The [Ogmore guide, page 2](https://casgliadywerin.cymru/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=2) describes the succession from Payn to his brother Patrick de Chaworth. The guide and modern catalogues differ by a year on some dates, but agree on Patrick for 1280. The [British Library catalogue](https://searcharchives.bl.uk/catalog/040-004066384) identifies him on the Camden Roll, number 149, around that year. Lordship is not proof that he was present at Ogmore on any particular day.

The [Ordinary of Medieval Armorials, Chaworth 1c1, D149](https://armorial.dk/ordinary/families20.pdf#page=1728) supports silver or white and red horizontal bars surrounded by black martlets. [Joseph Foster’s survey](https://upload.wikimedia.org/wikipedia/commons/f/f0/California_Digital_Library_%28IA_somefeudalcoatso00fostrich%29.pdf#page=87) records differences in counts between rolls. Here the design uses fourteen bands and eight birds. The exact proportions, textile, number and placement of the birds, and display above the keep are interpretive. I found no evidence for the former decorative wall hangings. The [single banner](Ogmore.html#flags) can be hidden in Details.

## Production and checks

The palisade and removal of hanging bars changed the scene. The afternoon lighting was recalculated in a separate background Cycles job with 40 samples and four bounces. The [lighting checks](reports/lighting.json) cover 40,911 charts and 47 probes. The browser and film use Three.js. [Original scene counts](reports/old-cost.json) · [Revised counts](reports/new-cost.json) · [Reflection checks](reports/reflections.json) · [Viewer checks](reports/controls.json)

For a local rebuild from the included map, use Node.js and Microsoft Edge for testing. The full archive includes all review media. To regenerate the optional original comparison images, place the earlier viewer at `../Ogmore-Three-Phase4/Ogmore.html`. The original stills are already included. The current scene can be rebuilt independently.

```powershell
npm ci
node tools/banks.mjs
node build.mjs --no-bake
node build.mjs
node tools/verify.mjs
node tools/check-build.mjs
node tools/site-test.mjs
node tools/enclosure.mjs
node tools/landing.mjs
node tools/route.mjs
node tools/clearance.mjs
node tools/current-test.mjs
node tools/reflections.mjs
npm test
```

For structural edits run `node tools/export.mjs`, then Blender in background mode with `--factory-startup -t 3 --python-exit-code 1 --python tools/cycles.py -- ward 16 40 4`, then `node tools/pack.mjs ward` before regenerating the banks and viewer. Run `node tools/compare.mjs --old` and `node tools/compare.mjs` to replace the paired stills. Run `node tools/glide.mjs`, `node tools/river-test.mjs` and `.\tools\encode.ps1 -FFmpeg "C:\path\to\ffmpeg.exe"` for the film.

[Credits](README.md) · [Production plan](Cinematic-plan.md)

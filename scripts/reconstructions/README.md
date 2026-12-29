# Welsh castle studies

Conwy, Caernarfon and Beaumaris join Harlech to complete the set of castles in the [Gwynedd World Heritage inscription](https://whc.unesco.org/en/list/374/). Dolbadarn, Caerphilly and Pembroke follow different Welsh princely and Marcher households. Harlech and the 27 other founding tours retain their own viewers. Each new tour is an interpretation in progress, subject to independent review.

| Research and controls | Reconstruction | Details to compare with the surviving fabric |
| --- | --- | --- |
| [Conwy](../../sites/conwy/README.md) | Around 1350 | The turn through the west barbican, the hall roof carried on arches, the bridge and higher court |
| [Caernarfon](../../sites/caernarfon/README.md) | Around 1325 | Polygonal towers and colour bands, kitchen vessels, the conjectural hall and high Queen’s Gate |
| [Beaumaris](../../sites/beaumaris/README.md) | Around 1330 | The tidal approach, successive defences, domestic gatehouse and chapel in a castle left incomplete |
| [Dolbadarn](../../sites/dolbadarn/README.md) | Around 1260 | The ridge between the lakes, an elevated entrance, two winding stair flights and evidence for the lost floors |
| [Caerphilly](../../sites/caerphilly/README.md) | Around 1326 | Two dams, the mill, island bridges and the great hall, including the disputed date of the alterations |
| [Pembroke](../../sites/pembroke/README.md) | Around 1310 | The angled entry, the keep’s stone dome, two halls and the cavern beneath the limestone headland |

## Rebuild and review

Work from the repository root with Node 24. For each id run the corresponding script. Without `--check`, it writes the site’s scene and terrain. Keep the resulting JSON with the source so a contributor can build the site without running a generator from a fork. The static build validates site data. It does not execute site scripts.

```sh
node scripts/reconstructions/conwy.mjs --check
node scripts/reconstructions/caernarfon.mjs --check
node scripts/reconstructions/beaumaris.mjs --check
node scripts/reconstructions/dolbadarn.mjs --check
node scripts/reconstructions/caerphilly.mjs --check
node scripts/reconstructions/pembroke.mjs --check
npm run check
npm run build
node scripts/heritage/test.mjs --browser
node scripts/community/browser.mjs
node scripts/reconstructions/review.mjs
```

Open the local `_build/castle-review/index.html`. The script captures the stage at every stop under the same light in both eras, with browser sizes of 1280 × 800 and 390 × 844, pixel ratio 1 and reduced motion. It also checks the lighter model, chapter keys, control activation and free flight. These are repeatable study views. Browser emulation leaves physical phone speed, battery and touch feel open. Check each gate at eye height. Inspect the other side of every facade before extending it.

## Limits and credits

The dates are representative. Check individual feature notes before interpreting a roof line, window, stair, arch joint, colour or level. In particular the artistic terrain grids and distant groups of trees suggest scale. Their elevation, position, species, shorelines and the absence of surrounding buildings do not record a surveyed landscape. Conwy omits much of the town and modern bridges, Caernarfon leaves out the borough and Beaumaris leaves the infilled moat as a depression. The water and lighting are illustrative. Close openings, circulation beyond the tour, archaeological registration and inhabited spaces need further work. Do not infer photographic or historical accuracy from automated checks.

The [viewer notes](../heritage/README.md#castle-studies) cover the shared CC0 surface maps and derived images. Each photograph has its own Wikimedia Commons record, author, CC BY-SA 4.0 terms, changes and descriptive text in `site.json` and the relevant evidence note. No reference plans are distributed. The generators and renderer use the project’s MIT code terms. Eligible original guide and model content follows CC BY-SA 4.0. OpenAI Codex assisted with research, interpretation, writing, programming and visual tests. A human must verify the evidence, rights and results before submission.

# Arms at the first restored stop

Choose a guided tour, step through the entrance and open the shield beside the household’s name. All 50 tours introduce the household at the first reconstructed stop. Switch to the present, move on or leave the tour to put the shield away. The article and its sources sit outside the spoken introduction. The viewer keeps its existing stop keys and chapter text.

## What the evidence supports

[Castle records](castles.mjs) and [site records](sites.mjs) give the person or house, dated role, context, shield and sources for each tour. Each record has a short account of the connection to the castle. Review the sources against the individual castle evidence and the phase shown in the guide. The year is often approximate. A monarch, holder of an estate or patron of building work might have lived elsewhere. For instance, the Dinefwr account distinguishes the king’s visit from the constable’s work.

- **Documented** claims include named grants, offices, individual visits, building work and descriptions of arms. The evidence links include the relevant record, page or section where available.
- **Inferred** choices include connecting a particular year to a family, using the arms of a lordship, spouse or branch, and choosing between variants recorded in different rolls. We use the later family device at Newcastle, the bishopric’s arms at Llawhaden and the Duchy’s at Kidwelly. Traditional or later arms are identified in the accounts. At Coity, Dinas Brân and Tretower the entry covers the family and omits a face.
- **Speculative** details include faces, ages, colours of clothing, hats and jewellery. An illustration can recur across a person’s lifetime. These portraits do not document anyone’s appearance, an encounter at the castle, an actual display of arms on the building or the exact arrangement of a historical shield.

## Illustrations and rights

Credit **Beyond the Ruins, Household arms and imagined portraits**, with OpenAI Codex and ImageGen. This directory contains the original project sources. Eligible illustrations and prose use [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) under the [project terms](../../LICENSE-CONTENT.md). Code uses [MIT](../../LICENSE). The underlying historical devices are identified for interpretation. The project claims no ownership of the arms or right to bear them.

[Arms](arms.mjs) draws 30 simplified SVG shields from descriptions using original paths. The catalogue key identifies the design. The 34 [portrait files](portraits) are new text-prompted illustrations in the style of illuminated miniatures. Grids were separated, resized to 264 × 264 and encoded as WebP. Each filename matches a portrait key in the two records above. Third-party paintings, photographs, archive scans and heraldic illustrations were neither traced nor bundled. Links are for reference and carry their own terms.

Codex assisted with research, prose, drawing, code and checks. Human review of the dates, residence, attributions, details of the shields and rights is still needed. Some sources were accessible through indexed extracts. Automated checks do not establish what a record says or whether its URL will keep working.

## Maintenance and checks

The build packs one record into each existing viewer bundle, ward scene or preview document. No external image requests, extra libraries or accounts are needed. External evidence links need a connection. To add a household, supply the relevant record, sources and a shield description. Use an explicit null portrait where a face cannot be justified. New examples and sites without a record continue to work.

Run from the project root with Node 24 after setup.

```sh
npm run check
npm run build
node scripts/households/browser-test.mjs --capture ogmore coity newcastle raglan newport dolbadarn
node scripts/households/browser-test.mjs --phone --capture ogmore coity newcastle raglan newport dolbadarn
```

The checks decode both kinds of image and verify inclusion in the built files. The browser test accepts site IDs or all current tours by default. It uses keyboard input on desktop and touch emulation with lighter graphics for `--phone` and `--landscape`. Use `--motion` for transitions, `--flight` for leaving the first stop or `--loss` to lose WebGL with the dialog open. Captures go in `_build/household-review`. To collect matching starting views, run the same test with `--before` against a build of the base revision.

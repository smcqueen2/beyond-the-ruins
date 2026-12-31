# Arms at the first restored stop

Choose a guided tour, step through the entrance and open the shield beside the household’s name. All 50 tours introduce the household at the first reconstructed stop. Switch to the present, move on or leave the tour to put the shield away. The article and its sources sit outside the spoken introduction. The viewer keeps its existing stop keys and chapter text.

## What the evidence supports

[Castle records](castles.mjs) and [site records](sites.mjs) give the person or house, dated role, context, shield and sources for each tour. Each record has a short account of the connection to the castle. Review the sources against the individual castle evidence and the phase shown in the guide. The year is often approximate. A monarch, holder of an estate or patron of building work might have lived elsewhere. For instance, the Dinefwr account distinguishes the king’s visit from the constable’s work.

- **Documented** claims include named grants, offices, individual visits, building work and descriptions of arms. The evidence links include the relevant record, page or section where available.
- **Inferred** choices include connecting a particular year to a family, using the arms of a lordship, spouse or branch, and choosing between variants recorded in different rolls. We use the later family device at Newcastle, the bishopric’s arms at Llawhaden and the Duchy’s at Kidwelly. Traditional or later arms are identified in the accounts. At Coity, Dinas Brân and Tretower the entry covers the family and omits a face.
- [Origins of the coat of arms](provenance.mjs) explains the choice of shield separately from the biography and the description of its design. For example, Newport uses Humphrey Stafford’s quartered seal of 1442. Caerphilly shows how the Parliamentary Roll distinguishes two men named Hugh Despenser. The precise shield on a particular wall or day usually remains unknown.
- **Speculative** details include expressions, ages and much of the dress. A portrait can recur across a person’s lifetime. The [portrait register](portrait-review.md) identifies what guided each impression, including much later pictures. The [captions and links](portrait-sources.mjs) appear in the expanded card. A link labelled **View source image** goes to the image in context. Other documentary sources appear under **Sources and credits**.

## Illustrations and rights

Credit **Beyond the Ruins, Household arms and portraits**, with OpenAI Codex and ImageGen. This directory contains the original project sources. Eligible illustrations and prose use [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) under the [project terms](../../LICENSE-CONTENT.md). Code uses [MIT](../../LICENSE). The project claims no ownership of the arms or right to bear them.

[Arms](arms.mjs) draws 30 simplified SVG shields from descriptions using original paths. The [18 portraits](portraits) interpret historical images and appear in 29 tours. Each filename matches a sitter in the register. The other 21 tours show the shield alone. In 18 of these we can name the person but lack a suitable picture. In three we can identify only the family. The [gallery](../../docs/review/households/households.webp) shows all 50 households. The project distributes its own artwork. External sources retain their own terms.

Codex assisted with research, prose, drawing, code and checks. Human review of the dates, residence, attributions, details of the shields and rights is still needed. Some sources were accessible through indexed extracts. Automated checks do not establish what a record says or whether its URL will keep working.

## Maintenance and checks

The build packs one record into each existing viewer bundle, ward scene or preview document. No external image requests, extra libraries or accounts are needed. External evidence links need a connection. Examples outside the tour catalogue still work without a record.

For each listed tour, supply a record, sources, shield description and provenance. Use a `sitter` key for a named person and `null` when the evidence supports only a family. In [the sitter records](portrait-sources.mjs), give each person a note explaining the image or why a portrait is missing. The build includes a portrait only when the record has an `image` link to the historical picture that informed it. Use `record` for documentary evidence such as a rejected attribution.

Run from the project root with Node 24 after setup.

```sh
npm run check
npm run build
node scripts/households/browser-test.mjs --capture ogmore coity newcastle raglan newport dolbadarn
node scripts/households/browser-test.mjs --phone --capture ogmore coity newcastle raglan newport dolbadarn
node scripts/households/browser-test.mjs --landscape --capture ogmore coity newcastle raglan newport dolbadarn
```

The checks decode both kinds of image and verify inclusion in the built files. The browser test accepts site IDs or all current tours by default. It uses keyboard input on desktop and touch emulation with lighter graphics for `--phone` and `--landscape`. Use `--motion` for transitions, `--flight` for leaving the first stop or `--loss` to lose WebGL with the dialog open. Captures go in `_build/household-review`. To collect matching starting views, run the same test with `--before` against a build of the base revision.

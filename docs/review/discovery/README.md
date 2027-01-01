# Finding a castle and continuing a visit

The [historical review](../evidence-and-names.md) lists the names, claims and sources. The [visual review](../visual-quality/README.md) ranks the views that most need attention. Both are AI-assisted desk reviews for human verification.

## Try the collection

1. From the homepage, start Ogmore in 3D, or browse all sites. With reduced motion or data saving enabled the film waits for Play. Pause should persist as you scroll away and return.
2. Search for **Castell Harlech**. Try **Castell Coety** and **Castell Casnewydd** in List and Map. Check that the result still belongs to the selected area. Open its card and copy the page address. Without JavaScript the same page still has the site summary, guide and evidence.
3. Take a tour, move beyond the opening and return to the collection. Continue the last tour there or choose **Resume tour** on the castle page. **Start from the beginning** keeps the original route available. A visit saves the stop, not the exact camera position or audio playhead.
4. Finish a tour. The homepage stays the main action. The nearby link points to another castle’s history page. It uses the nearest published map point by great-circle distance. It provides no directions or assurance of public access.
5. Under **Credits and privacy**, clear saved visits or turn off saving. In a browser that blocks storage the catalogue, guides and tours still work.

## How it is built

The built catalogue links to `castles/<id>/` for castles and `sites/<id>/` for other building types. [The static generator](../../../scripts/community/details.mjs) fills the shared template from the same records used by the original query-string pages. Existing site and castle query links remain valid. The homepage contains a text directory for browsers without JavaScript. The sitemap lists the homepage and one canonical page per site. Preview metadata uses the existing photograph where the licence is recognised, with its creator, licence and source in the structured data. External services decide what to show.

[Tour information](../../../scripts/community/tour-info.mjs) comes from the current narrated routes. Approximate minutes are rounded from the MP3 frame counts at normal speed, excluding optional visits and the optional walk through the gate. Newcastle uses the shorter default readings. A visitor can take longer to explore, change eras and listen to extended readings. No audio downloads are needed to calculate a time in the browser.

The hosted viewers use [a small shared script](../../../assets/tour-memory.js) to record the site, guided bookmark, last update and completion in browser storage. Only known chapter keys can be resumed. The progress feature does not send stored history to an endpoint. Clearing visits leaves the theme and other browser settings alone. Portable viewers stay independent.

## Reproduce the review

From the project root with Node 24 and Edge, run the following commands. Set `CHANNEL=chrome` for the shared browser checks on Chrome.

```sh
npm run setup
npm run check
npm run build
node scripts/check-rights.mjs
node scripts/narration/catalogue.mjs --strict
node scripts/community/details-browser.mjs
node scripts/community/visits-browser.mjs
node scripts/community/browser.mjs
node scripts/community/samples.mjs
node scripts/community/browser.mjs _build/samples
node scripts/tour-actions-test.mjs --lite ogmore coity newcastle harlech conwy newport
```

The [rights register](../../rights.json) covers the existing source groups. These checks do not establish clearance or historical accuracy. No new paid service, account, voice or illustration was used.

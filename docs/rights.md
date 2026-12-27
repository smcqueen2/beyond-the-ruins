# Can I use this material?

A source can support a claim even when its illustrations cannot be copied. For example, cite an archive plan to explain a wall position, describe your interpretation and draw a new schematic from permitted measurements. If you want to reproduce, trace or adapt the plan, first check the item's specific terms. A credit alone does not establish permission.

## Before submitting

1. **Identify the work.** Record a public credit name, original title, stable source URL, licence name and version, link to its terms, applicable notices, and what you changed. Separate each layer in a composite. Include this in the relevant site record and evidence notes, so the credit survives a squash merge.
2. **Check scope.** Verify the original file page or archive record. Check permission for public redistribution, modification, commercial reuse, offline copies and derivative outputs. If unclear, link to the record and omit the file. Discuss unusual terms before preparing a PR. A non-commercial, no-derivatives or website-only permission is unsuitable for our normal remixable collection.
3. **Protect people and places.** Work on a copy. Strip camera GPS, device identifiers, contact details and embedded previews, then inspect the exported file. Preserve attribution separately. Avoid identifiable bystanders, children, private interiors, addresses and restricted archaeological locations. Obtain specific permission for voices and likenesses. Keep private permission records out of GitHub.
4. **Check the result.** Test captions, licence links and changes in the landing page, guide, viewer, downloadable copy and any social image affected. Keep labels accessible without hover. Mention edits and any AI tools in your PR. Verify generated material independently and never present a synthetic image as a present-day photograph.
5. **State your rights.** You retain ownership. Submit your own eligible code under [MIT](../LICENSE), original writing and model designs under [CC BY-SA 4.0](../LICENSE-CONTENT.md), and identified third-party material under its existing terms. You must have authority to do this. If you only want to suggest a source, [share the link](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=media.yml).

For an existing photograph a public credit might read “Ruins of Coity Castle, viewed from the West Gate, [John Lord](https://commons.wikimedia.org/wiki/File:Ruins_of_Coity_Castle,_viewed_from_the_West_Gate_(geograph_2125809).jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Converted to WebP, resized and cropped for display.” Recheck the file page before reuse. Use the exact version for each asset.

## Where the records live

- **New sites** use the local photo details in [site.json](authoring.md), alongside references for the guide, geometry, terrain and any embedded textures. Keep an absent photograph empty as described in the authoring guide. Do not duplicate these entries in the Welsh legacy photo list.
- **Existing Welsh catalogue** photographs are indexed in [rights.json](rights.json) with the catalogue id, path, title, creator, source, licence, change description and SHA-256. Update the catalogue credit and matching register row together. After a replacement, recalculate the digest using the command below. State the date and evidence of source review in the PR before changing `review` from `catalogue-record` to `source-checked`.
- **Shared sources** are indexed by group in the same register. `included` means used in the project, `reference` identifies research sources, `service` identifies a remote provider and `review` flags unresolved checks. Follow each group's `records` for per-site and per-file details. Add a group for a new shared source, or update the relevant records for a new asset in an existing group.
- **Third-party code** keeps the upstream notices. Preserve Three.js notices, the character and motion credits, and [map package notices](../assets/map/vendor-licenses.txt) in the output. Follow the [map rebuild instructions](../scripts/map/README.md) when changing vendor code.

```sh
node -e "const f=require('node:fs'); console.log(require('node:crypto').createHash('sha256').update(f.readFileSync(process.argv[1])).digest('hex'))" assets/photos/coity.webp
node scripts/check-rights.mjs
```

The offline check compares catalogue credits and image bytes, rejects unregistered files in `assets/photos`, checks legacy licence labels and URLs, and checks that group records exist. New site metadata is checked through the site authoring commands. No automated check establishes ownership, tests every source URL or proves that a build carries all required notices.

## Review outstanding before wider promotion

The initial register transcribes 28 catalogue records, including 26 CC BY-SA and two CC BY photographs. The [photo review](photo-review.md) records 22 matching creator and licence pairs and six unresolved file pages. Confirm the precise originals, transformations and displayed credits before marking a source checked. The source groups index known materials. They do not establish clearance or complete coverage.

| Review | Evidence needed for release |
| --- | --- |
| Original contributions | Confirm authority for prior work, including work in older releases and other contributors' files. Exclude any unclear material from a general licensing claim. |
| Photographs and archive records | Record each photo's source revision, attribution and changes. Review [Coity](../castles/coity/evidence/README.md) and [Newcastle](../castles/newcastle/evidence/README.md) for Heneb, Coflein and collection-specific limits. Keep unlicensed drawings as links. |
| Map and terrain | Check [location sources](ruin-locations.md), tile attribution, [relief](map-relief.md) and per-site terrain records against the actual crop and output. Do not assume Welsh dataset terms cover other countries. |
| Models and media | Check source, conversions and redistribution terms for character motion, synthetic voice and ambience. Trace rendered images, posters, video, generated guides, embedded model data and release archives to their inputs. Check Web and offline notices separately. |

The owner should record dated findings and evidence, remove or replace uncleared material from the affected distribution, and recheck published copies before promoting them. For a concern, use the [contact route](../CODE_OF_CONDUCT.md#reporting) without disclosing private evidence publicly.

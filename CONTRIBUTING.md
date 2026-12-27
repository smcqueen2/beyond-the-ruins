# Contributing to Beyond the Ruins

Help document what survives of a ruined castle or explore how it might have looked in use. A site suggestion, present-day photograph, historical source, or correction is a useful contribution in its own right.

## Propose a ruin

Check the [live catalogue](https://smcqueen2.github.io/beyond-the-ruins/#explore) and [open issues](https://github.com/smcqueen2/beyond-the-ruins/issues) for the site. [Open a ruin proposal](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=propose-a-ruin.md) with the name, location, a heritage record or other reliable source, and any photographs or research you can contribute. For a small correction to an existing entry, you can open a pull request directly.

## Add a catalogue entry

1. Fork the repository and create a branch from `main`. A focused pull request for one ruin is easiest to review.
2. Add an object to `catalogue.ruins` in [assets/ruins.js](assets/ruins.js). Give it a unique, stable `id` using lower-case letters, numbers and hyphens. Match an existing `area` label exactly if the ruin belongs to that collection. The site builds the area selector when the catalogue has more than one distinct area.
3. Set `location` to the ruin’s latitude and longitude in decimal degrees. Record the source in [the location register](docs/ruin-locations.md). The map reads this entry directly and expands to include sites beyond the current overview.
4. Write a short, sourced `summary` about the surviving ruin. You can also set `visit` to an official visitor or heritage-record URL. Until there is a working viewer, use `ruin.html?castle=<id>` as the destination so the shared detail page opens for that ruin.
5. Add at least one feature-level note to `confidence` using the requirements below. This applies at every catalogue stage, including `planned`.

This abbreviated Coity entry shows the required confidence record and uses the photo placeholder for illustration.

```js
{
  id: "coity",
  name: "Coity Castle",
  area: "Bridgend area, South Wales",
  location: { lat: 51.52214, lng: -3.55360 },
  image: null,
  status: "in-progress",
  destination: "ruin.html?castle=coity",
  summary: "The ruined keep and curtain walls at Coity record centuries of rebuilding.",
  confidence: [
    {
      feature: "Later rebuilding",
      level: "documented",
      basis: "Cadw records major rebuilding in the 14th and 15th centuries.",
      sources: [
        { label: "Cadw · Castell Coety", url: "https://cadw.gov.wales/visit/places-to-visit/castell-coety" },
      ],
    },
  ],
},
```

Every card leads to the castle’s detail page. Use **planned** before research begins, **researching** while gathering evidence, and **in-progress** while modelling. Set **preview** for a working draft. Use **ready** and a viewer **destination** when the main features have evidence notes and the visitor journey has been tested. Check each viewer’s materials and data credits on its detail page.

## Historical confidence

Every entry needs at least one note describing what is known about the ruin. A note’s `feature` identifies the particular claim, its `level` classifies it, and its `basis` explains the evidence or interpretive decision in plain language. Its `sources` list contains titled links that visitors can follow.

| `level` | When to use it |
| --- | --- |
| `documented` | A surviving feature, archaeological survey or historical record directly supports the claim. Cite that source. |
| `inferred` | Partial evidence or a comparable building supports an interpretation. Cite the evidence or comparison and explain the reasoning. |
| `speculative` | Evidence for the depicted feature is insufficient and the reconstruction makes an artistic choice. Explain the gap and cite relevant context or project notes where available. Use `sources: []` when there is no relevant reference. |

Classify individual claims. For example, record a surviving keep footprint as documented and its reconstructed roof as a separate inferred or speculative feature. Before moving a reconstruction to `ready`, cover the major visible features and material assumptions in the viewer, film or render. Record which decisions used AI assistance in the accompanying evidence notes. [London Charter · Documentation](https://www.london-charter.org/documentation.html)

Run `node scripts/check-catalogue.mjs` from the checkout. Pull request and Pages deployment checks reject missing or malformed records, including documented or inferred claims without a source link. Reviewers check whether the cited material supports the claim and whether the record covers the main features shown.

## Photos, evidence and rights

- Use a real photograph of the surviving ruin. Put an optimised landscape image in [assets/photos/](assets/photos/) and check how it crops on the card. In the `image` object, supply `path`, descriptive `alt` text, `title`, `author`, `source` and `license: { label, url }`. Use a stable link for the original photograph in `source`. Follow the Coity entry for a complete example. [Catalogue data](assets/ruins.js)
- Use material you have permission to share publicly. Record the creator, original source, licence and changes such as cropping or colour edits. The site credits already identify resizing and display cropping. Note other edits in the asset’s evidence notes or pull request. For your own photograph, name yourself as the creator and state its reuse terms. Use `image: null` if you still need a photograph with suitable terms.
- For substantial research or a reconstruction, keep the fuller source record, method and interpretation notes in `castles/<id>/evidence/README.md`. Link it from relevant confidence notes using its public GitHub URL. [Ogmore evidence notes](castles/ogmore/evidence/README.md)

The repository currently has no project-wide licence. Existing assets and third-party components retain their own terms. [GitHub’s guide to repository licensing](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository)

## Add a 3D reconstruction

Start with the [Ogmore reconstruction guide](docs/realism/README.md). It covers survey controls, masonry, terrain, Cycles daylight and matched visual checks. The [Coity and Newcastle studies](docs/realism/studies.md) include a reversible material trial. Give a contributor or language model [one feature brief](docs/realism/brief.md) and keep the review record with the scene.

Use `castles/<id>/` for the reconstruction and a short README covering the period shown, evidence, credits, how to open the scene and any rebuild steps. Follow Ogmore’s layout and put the browser viewer under `castles/<id>/threejs/`. Keep large Blender archives and finished masters for versioned releases. Source scripts, evidence notes, manageable previews and checksums belong with the reconstruction. [Ogmore source and rebuild notes](castles/ogmore/README.md)

When the viewer is ready, point the catalogue entry to its HTML page and set the status to `ready`. Use paths relative to the site or viewer so the files work under the `/beyond-the-ruins/` GitHub Pages path. Keep Three.js on the viewer page. Update the **Prepare static site** step to include the viewer, its runtime assets and licence notices at their intended relative paths. [Pages workflow](.github/workflows/pages.yml)

## Guided experiences

Welcome visitors to a specific place and time. Introduce the occupants and distinguish ownership from who might actually have been present. Start with a detail visitors can spot and give them something to try. At each stop, explain one feature and link its evidence. Finish with a reflection, replay, free exploration, sources and a way back to all ruins.

The [Ogmore tour](castles/ogmore/threejs/src/tour.js) holds the spoken text, sources, camera and plan position. [Scene markers and narration](castles/ogmore/threejs/src/guide.js) use local east, north and height in metres. Give every marker a keyboard-accessible name and test its alignment in portrait and landscape. Keep a text equivalent for everything spoken. To add a human recording set the stop’s **audio** property to a relative URL, credit the speaker with permission and package the audio file in Pages and offline releases. Without a recording, Listen uses the visitor’s device voice.

Keep animation optional, respect reduced motion, and test both baked and fallback lighting. Run `node tools/visitor-test.mjs` and `node tools/tour-test.mjs` from the built Ogmore viewer directory with Edge installed. Include your browser, viewport sizes and any unverified hardware in the pull request.

## Preview and open a pull request

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the checkout and visit [the local homepage](http://127.0.0.1:8000/). For a catalogue change, check that the card and its destination work at desktop and phone widths and that you can reach and activate the card with Tab and Enter. Open the ruin’s **Historical confidence** notes and check the explanations and source links. If you added an area, try selecting it and switching back to **All areas**. Check that the photo and credit appear, or that the labelled placeholder appears.

For a viewer contribution, run all commands from **Prepare static site**, including the viewer staging script, in Bash from the checkout. Then run `python3 -m http.server 8001 --bind 127.0.0.1 --directory _build` and open [the staged site](http://127.0.0.1:8001/pages/) in a WebGL 2 browser. This checks both the packaged files and a project subpath. Follow the catalogue link and try the flight controls. [Pages workflow](.github/workflows/pages.yml)

Open a pull request against `main`. Summarise the ruin and status, link any related issue and sources, and include relevant asset credits and the checks you ran. A screenshot or short capture helps reviewers check visible changes. Maintainers handle publication through the Pages workflow.

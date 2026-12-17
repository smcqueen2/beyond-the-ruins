# Contributing to Beyond the Ruins

Help document what survives of a ruined castle or explore how it might have looked in use. A site suggestion, present-day photograph, historical source, or correction is a useful contribution in its own right.

## Propose a ruin

Check the [live catalogue](https://smcqueen2.github.io/beyond-the-ruins/#explore) and [open issues](https://github.com/smcqueen2/beyond-the-ruins/issues) for the site. [Open a ruin proposal](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=propose-a-ruin.md) with the name, location, a heritage record or other reliable source, and any photographs or research you can contribute. For a small correction to an existing entry, you can open a pull request directly.

## Add a catalogue entry

1. Fork the repository and create a branch from `main`. A focused pull request for one ruin is easiest to review.
2. Add an object to `catalogue.ruins` in [assets/ruins.js](assets/ruins.js). Give it a unique, stable `id` using lower-case letters, numbers and hyphens. Match an existing `area` label exactly if the ruin belongs to that collection. The site builds the area selector when the catalogue has more than one distinct area.
3. Write a short, sourced `summary` about the surviving ruin. You can also set `visit` to an official visitor or heritage-record URL. Until there is a working viewer, use `ruin.html?castle=<id>` as the destination so the shared detail page opens for that ruin.

This example uses the labelled photo placeholder.

```js
{
  id: "example-castle",
  name: "Example Castle",
  area: "Bridgend area, South Wales",
  image: null,
  status: "planned",
  destination: "ruin.html?castle=example-castle",
  summary: "Replace this with a short, sourced description of the surviving ruin.",
},
```

| `status` | When to use it | Card action |
| --- | --- | --- |
| `planned` | The ruin is listed for future research or reconstruction. | View ruin |
| `researching` | Evidence is being gathered or assessed. | View ruin |
| `in-progress` | Reconstruction work is under way. | View progress |
| `ready` | A tested viewer is included in the same release and opens directly from the catalogue. | Fly through in 3D |

## Photos, evidence and rights

- Use a real photograph of the surviving ruin. Put an optimised landscape image in [assets/photos/](assets/photos/) and check how it crops on the card. In the `image` object, supply `path`, descriptive `alt` text, `title`, `author`, `source` and `license: { label, url }`. Use a stable link for the original photograph in `source`. Follow the Coity entry for a complete example. [Catalogue data](assets/ruins.js)
- Use material you have permission to share publicly. Record the creator, original source, licence and changes such as cropping or colour edits. The site credits already identify resizing and display cropping. Note other edits in the asset’s evidence notes or pull request. For your own photograph, name yourself as the creator and state its reuse terms. Use `image: null` if you still need a photograph with suitable terms.
- Link sources for dates, surviving features and other historical claims in the pull request. For substantial research or a reconstruction, put the sources and interpretation notes in `castles/<id>/evidence/README.md`. Say what the surviving evidence supports, what you inferred, and where AI-assisted work informed the scene. [Ogmore evidence notes](castles/ogmore/evidence/README.md)

The repository currently has no project-wide licence. Existing assets and third-party components retain their own terms. [GitHub’s guide to repository licensing](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository)

## Add a 3D reconstruction

Use `castles/<id>/` for the reconstruction and a short README covering the period shown, evidence, credits, how to open the scene and any rebuild steps. Follow Ogmore’s layout and put the browser viewer under `castles/<id>/threejs/`. Keep large Blender archives and finished masters for versioned releases. Source scripts, evidence notes, manageable previews and checksums belong with the reconstruction. [Ogmore source and rebuild notes](castles/ogmore/README.md)

When the viewer is ready, point the catalogue entry to its HTML page and set the status to `ready`. Use paths relative to the site or viewer so the files work under the `/beyond-the-ruins/` GitHub Pages path. Keep Three.js on the viewer page. Update the **Prepare static site** step to include the viewer, its runtime assets and licence notices at their intended relative paths. [Pages workflow](.github/workflows/pages.yml)

## Preview and open a pull request

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the checkout and visit [the local homepage](http://127.0.0.1:8000/). For a catalogue change, check that the card and its destination work at desktop and phone widths and that you can reach and activate the card with Tab and Enter. If you added an area, try selecting it and switching back to **All areas**. Check that the photo and credit appear, or that the labelled placeholder appears.

For a viewer contribution, run the copy commands from **Prepare static site** in Bash from the checkout. Then run `python3 -m http.server 8001 --bind 127.0.0.1 --directory _build` and open [the staged site](http://127.0.0.1:8001/pages/) in a WebGL 2 browser. This checks both the packaged files and a project subpath. Follow the catalogue link and try the flight controls. [Pages workflow](.github/workflows/pages.yml)

Open a pull request against `main`. Summarise the ruin and status, link any related issue and sources, and include relevant asset credits and the checks you ran. A screenshot or short capture helps reviewers check visible changes. Maintainers handle publication through the Pages workflow.

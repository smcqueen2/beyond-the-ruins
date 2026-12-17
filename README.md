# Beyond the Ruins

A collection of 3D reconstructions exploring how ruined castles might have looked in use. Each castle has its own source files, visual record and notes on what survives and what has been inferred.

## Website

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository and open [the local homepage](http://127.0.0.1:8000/). The catalogue lives in [assets/ruins.js](assets/ruins.js). Set a ruin’s `image` to `null` for a labelled placeholder. Use `ruin.html?castle=<id>` for a detail view, or set the destination to a working viewer when marking a ruin `ready`. The area selector appears once the catalogue contains more than one distinct area. Coity and Newcastle use the brief’s sample stages.

To publish on GitHub Pages when ready, select **GitHub Actions** as the Pages source and run **Deploy Beyond the Ruins** from the default branch. The workflow packages the homepage, detail view, site assets and the self-contained Ogmore viewer with its licence. Confirm the account supports Pages from a private repository and that the selected media is approved for public release before enabling publication. See [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

![Ogmore Castle seen from the Ewenny, with the keep, gate and bridge](castles/ogmore/review/Ogmore.jpg)

## Ogmore Castle, Wales · around 1280

*Into the Ward* starts just above the stepping stones on the River Ewenny. At 22 seconds the view cuts to the bridge, travels through the gate, then rises over the inner courtyard.

- [Watch or download the 40-second review film](castles/ogmore/review/Into-the-Ward.mp4) or [inspect the 24-frame storyboard](castles/ogmore/review/Contact.jpg).
- [View the two-second HD gate sample](castles/ogmore/review/Gate-study.mp4) from the higher-quality render.
- [Download the packed Blender scene](https://github.com/smcqueen2/castles-in-their-prime/releases/tag/ogmore-v0.1.0) or [rebuild it from the source](castles/ogmore/README.md).
- [Read the evidence and credits](castles/ogmore/evidence/README.md), including the reason for leaving out the later courthouse.

To use the timeline controls and inspect individual frames, clone or download the repository, then open [Review.html](castles/ogmore/review/Review.html) locally. The film is silent. The reconstruction is interpretive and shows the exterior and courtyard.

## Ogmore in Three.js · Phase 5B

![Ogmore Castle seen across the stepping stones on the Ewenny](castles/ogmore/threejs/review/breeze-new.webp)

Clone or extract the repository and open [Review.html](castles/ogmore/threejs/Review.html) locally. Compare twelve perspectives with Phase 5 or switch between four daylight conditions. Choose **Explore in 3D** to orbit the castle or **Fly from here** to move freely from the selected view. [Ogmore.html](castles/ogmore/threejs/Ogmore.html) also works as a single offline file in a WebGL 2 browser.

Phase 5B refines the stonework, timber, slate, vegetation and riverbank while preserving the researched layout. See the [production notes and tests](castles/ogmore/threejs/Phase-5B.md), [controls and credits](castles/ogmore/threejs/README.md) and [earlier Phase 5 film](https://github.com/smcqueen2/castles-in-their-prime/blob/6849a996029e7f29ada52930c219706e69a27144/castles/ogmore/threejs/review/breeze.mp4).

## Project conventions

Keep each site under its own directory in [castles](castles/). Put large, versioned Blender scenes and finished masters in releases. Keep source scripts, references, manageable previews and checksums in Git. See the [handover notes](docs/handover.md) for future ownership and naming.

Third-party material retains its own terms. See the homepage and reconstruction credits for attribution.

# Learn to contribute

Start with something you can see. At [Ogmore](https://beyond-the-ruins.pages.dev/ruin?site=ogmore), compare the photograph with a reconstructed stop. Which stones still stand? Which walls could have risen higher? Which details could the builders have chosen differently? Open **Historical confidence** and follow one source before editing anything.

| If you have… | First useful result | Next step |
| --- | --- | --- |
| Five minutes | A precise correction and supporting link | [Correction form](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=correction.yml) |
| Local knowledge | A proposal with the local name, period and record | [Suggest a place](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=propose.yml) |
| A photograph or plan | A reusable source with credit and permissions | [Rights guide](rights.md) and [asset form](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=media.yml) |
| A browser | A tested observation about a real visitor journey | [Starter tasks](starter-tasks.md) |
| Writing or modelling skills | One sourced chapter or the first measured wall | [Site authoring](authoring.md) and [examples](../examples/) |
| Coding skills | A focused change with a regression test | [Contribution workflow](../CONTRIBUTING.md) and [operations](operations.md) |

## Your first local change

Use [GitHub's fork workflow](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/fork-a-repo) and Git. Install Node.js 24 with npm. The precise project version is in [.node-version](../.node-version). The repository contains substantial 3D and review assets. A shallow clone reduces the history downloaded.

```sh
git clone --depth 1 https://github.com/YOUR-USERNAME/beyond-the-ruins.git
cd beyond-the-ruins
git switch -c improve-one-guide
npm run setup
npm run dev
```

Replace `YOUR-USERNAME` with your fork owner. Open the local URL printed by the server. Use another terminal in the repository for checks. Stop the server with Ctrl+C. If you only want to suggest a wording correction, the issue form works without a checkout.

### Exercise 1 · Improve a chapter

1. Open [Harlech's evidence](../castles/harlech/evidence/README.md). Pick one row and find its stop in [the scene](../castles/harlech/scene.mjs).
2. Follow the reference. Draft a sentence in your own words that helps someone identify the feature. Edit the paragraph under its matching `## stop-id` in [Harlech’s guide](../castles/harlech/guide.md). Keep the stop key and leave the camera alone. Each shared Welsh stop needs at least 42 words of narrative.
3. Check the [phrase list](../scripts/wards/chapters.mjs) if changing the caption, and update the evidence table if the claim changes. The linked words must remain in the text and the named source must resolve. When the number of distinct evidence URLs changes, run `node scripts/wards/lighting-report.mjs` and include the updated `scripts/wards/Lighting.md`.
4. Stop your first server. Run `npm run site:check -- harlech` and `npm run site:preview -- harlech`. This legacy preview runs the full build. Inspect the new guide and the same stop in 3D. Check the source link and the route back. Include your verification and any uncertainties in the PR.

### Exercise 2 · Build a site of your own

Stop any other preview on the same port. To inspect an example first, try `npm run site:preview -- riverside-mill` and stop it with Ctrl+C. Pick a place you know, agree a stable id in a proposal and follow [authoring](authoring.md). Replace `my-site` in each command. Keep practice data local.

```sh
npm run site:new -- my-site
npm run site:preview -- my-site
```

Preview accepts the starter draft. Replace the example details in `site.json` and record your research in `README.md`. Check the local names, country, period, location, source and confidence of each claim. A catalogue record can stand alone. Remove the generated `guide.md` and `scene.json` from your new folder if you have no guide or model to offer. Otherwise replace their sample content. Never submit a demonstration model as a historical reconstruction.

Once ready, remove the `draft` field and run `npm run site:check -- my-site`. Check the real visitor experience with `npm run dev` and use `npm run build` for the final staged result. Drafts intentionally fail publication checks. For existing Welsh models, `npm run site:bake -- harlech` is an advanced rendering step requiring Blender. For a new community site the bake command packages a real-time model. A change confined to `guide.md` needs no bake. The shared Welsh tours still use the entire `scene.mjs` in the lighting check. Even a caption edit there requires a new bake. Ask for help on the issue if you need one.

For a first model, use one feature from a [worked example](../examples/). Establish scale from a documented distance, set the surviving structure, then add the uncertain past phase separately. Record assumptions, compare both states from the same camera and ask someone to identify the difference. Follow the [realism guide](realism/README.md) for deeper work on survey, material, lighting and review.

## Find the source for an existing guide

| Site | Edit here | Also check |
| --- | --- | --- |
| Community site | `sites/<id>/site.json` and `guide.md` | Optional `scene.json`, keyed views and sources |
| 25 shared Welsh tours | `castles/<id>/guide.md` for narrative, `scene.mjs` for captions and views, and `evidence/README.md` for citations | [Chapter links](../scripts/wards/chapters.mjs), [entrances](../scripts/wards/entrances.mjs), [western entrances](../scripts/wards/entrances-west.mjs) and [passage](../scripts/wards/passage.mjs) |
| Coity | [stories.js](../castles/coity/threejs/src/stories.js) | [Coity evidence](../castles/coity/evidence/README.md) |
| Newcastle | [chapters.mjs](../castles/newcastle/threejs/src/chapters.mjs) | [Newcastle evidence](../castles/newcastle/evidence/README.md) |
| Ogmore | [reading.js](../castles/ogmore/threejs/src/reading.js) and [stories.js](../castles/ogmore/threejs/src/stories.js) | [Spoken text, timings and guide rebuild](../castles/ogmore/threejs/README.md) |
| Welsh catalogue summaries | [assets/ruins.js](../assets/ruins.js) | [Map pin provenance](ruin-locations.md) and [rights register](rights.md) |

Edit the sources and rebuild. Changes to generated HTML, minified JS, `_build` files or offline snapshots alone will be lost. For a camera or geometry change consult the [shared viewer instructions](../scripts/wards/README.md) before regenerating routes or lighting. For Ogmore, check that the transcript still matches the recording. Flag any spoken change that needs a new recording and have the reviewer resolve it before publication.

## Working with an assistant

Give a coding assistant a focused task and review its sources yourself. For example, replace the items in square brackets in this brief.

> Read AGENTS.md and CONTRIBUTING.md. Check the existing [site] guide and evidence for [stop]. Compare the claim about [feature] with [specific source and page]. Point out uncertainty before making a small correction in the source guide. Preserve stop keys, credit, spoken timing and model geometry. Run the relevant checks. Show me the wording, exact evidence, files changed and anything that still needs human review. Leave publication to the owner.

## If you get stuck

- **An unknown npm command** usually means the terminal is inside a viewer directory. Return to the folder containing the project README.
- **A missing dependency** calls for checking `node --version` and running `npm run setup` in the root. Avoid changing lockfiles to fix a local install.
- **A new site fails validation** means you should address the first named field, file or chapter key. Recheck with the same site id and consult [authoring](authoring.md).
- **A guide shows stale text** calls for a rebuild, checking the served directory and reloading the matching stop. Avoid editing a generated copy.
- **For a visual change that is hard to assess**, ask for a review. Share the same camera, screen size and movement setting before and after. Use the [bug form](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=bug.yml) for reproducible problems.

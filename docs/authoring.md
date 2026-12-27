# From a local story to a published site

A building can matter to one street, a town or a whole country. Start with something you know about a ruined or deteriorating place and a source that another person can check. A short history can stand alone. For a correction to an existing guide, use [the source map](learn.md#find-the-source-for-an-existing-guide).

## Try the workshop

Install Git and the Node 24 version in [the version file](../.node-version). In a branch of your fork, use a terminal in the project folder. The commands are the same on Windows and Linux.

```sh
npm run setup
npm run site:preview -- riverside-mill
```

Open the printed address. Move between stops and compare the chimney and roof in both eras. Press Ctrl+C to stop. Try `valley-abbey`, `desert-court` or `terrace-house` next. All four [practice sites](../examples/) are fictional. Their locations and interpretations are exercises only.

## Start your own entry

```sh
npm run site:new -- old-watermill
npm run site:preview -- old-watermill
```

Choose a unique short id in lower-case letters, numbers and hyphens. Keep it stable so bookmarks work. The first command creates a folder in `sites/` and refuses to overwrite an existing entry. Edit the files there. Restart the preview to see changes. On a busy port, set `$env:PORT=8784` in PowerShell or `export PORT=8784` in a Linux shell.

For a simple listing, keep `site.json` and your research notes in `README.md`. Omit the generated sample scene and guide. Replace all practice data and remove the `draft` field before submission. Include at least one public source in a confidence note or chapter. Drafts are rejected during a release build.

| Stage | What appears |
| --- | --- |
| `planned` | A sourced introduction and any available photograph or guide |
| `researching` | Site history and an optional independent guide |
| `in-progress` | The available guide and a preview if a model exists |
| `ready` | A reviewed model, guide and linked tour |

A single-site preview shows a draft model at any stage. Check the production result too. Never mark the teaching model ready as a historical reconstruction.

## Fill in site.json

Open [the mill record](../examples/riverside-mill/site.json) alongside your own. Keep the JSON quotes and avoid trailing commas.

- Give the building a `name`, a `type` such as Theatre or Mill, a `country` and an `area` such as a town or province. Use optional `aliases` for other names. Keep native spelling.
- Describe the phase shown in `period` using an honest label such as “Around 300 BCE” or “Late 19th century”. Use the optional `phases` array for other phases. Supply an optional `language` tag for the guide.
- Write a concise `summary`, `significance`, current `condition` and historic `purpose`. List public credit names in `contributors`. An optional `visit` URL should point to a responsible public source.
- Set `location` to WGS 84 decimal coordinates such as `{"lat":51.48,"lng":-3.61}` or `null`. Mark a generalised location with `"approximate":true`. Omit coordinates if disclosure could invite trespass or endanger the building. Generalise or remove **the underlying coordinates** from every file, including terrain references, photographs, local notes and model metadata. A label cannot hide published coordinates.
- Add [confidence notes](../CONTRIBUTING.md#historical-confidence). Link each documented or inferred feature to its evidence. Explain the assumptions behind speculative choices. Set `image` to `null` until a suitable present-day photograph is available.

A confidence item looks like the following. Substitute the actual feature, evidence and record.

```json
{
  "feature": "Location of the wheel pit",
  "level": "inferred",
  "basis": "The channel lines up with a recess on the survey. The wheel itself is missing.",
  "sources": [{"label": "Survey, figure 3", "url": "https://example.org/survey"}]
}
```

## Write the guide

Use a small Markdown subset in `guide.md`. Begin each chapter with a unique, permanent key, then a space, vertical bar and title. Leave a blank line between paragraphs. Add at least one source per chapter on a line of its own. Use public HTTPS links. These placeholder links must be replaced.

```md
## water | Follow the water

Look at the channel beside the wall. Which way would the water have travelled?

![A channel in front of the north wall](channel.webp)

- [Survey, figure 3](https://example.org/survey)
```

Images are optional. Other prose stays plain text. Raw HTML is escaped. Each chapter appears in the illustrated guide and, when present, in the 3D viewer. The guide works without JavaScript. The same key links to the corresponding camera. Keep links and licence notices with the published material.

## Include images, terrain or a model

Keep authorised media in the same directory. Supply a credit object for `image` and list any additional picture or `model.glb` credit objects in the `media` array. Reuse a credit once per file. Include a descriptive alt for the main photo. Follow [rights and permissions](rights.md) and remove camera metadata from a copy before submitting.

```json
{
  "path": "channel.webp",
  "title": "Channel on the north side",
  "author": "Your public credit",
  "source": "https://example.org/photo",
  "license": {"label":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0/"},
  "changes": "Cropped and resized",
  "alt": "A narrow stone channel beside a brick wall"
}
```

Use a [plain geometry scene or a self-contained GLB](../scripts/heritage/README.md). Establish scale, orientation and one documented feature first. Add surviving fragments and past additions separately. Choose useful cameras. Import a locally sourced elevation grid when needed, with its licence and accuracy. Compare matching views and record any unresolved issues in your notes.

## Review and submit

```sh
npm run site:check -- old-watermill
npm run check
npm run build
```

Use `npm run dev` to build and serve the whole site. Check list, map, filters, keyboard, a small screen and direct chapter links. Check what is visible with no image, no location or no 3D. Build output is local to `_build/`. The `site:bake` command packages a general model with real-time lighting. For a shared Welsh reconstruction it invokes the separate Blender lighting workflow. Only geometry and lighting changes there need a bake.

Open a [focused pull request](../CONTRIBUTING.md#open-a-pull-request) with evidence, rights, comparison images and tests. A maintainer can ask for clarification before any publication.

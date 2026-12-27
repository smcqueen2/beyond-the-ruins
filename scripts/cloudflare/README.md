# Cloudflare Pages trial

GitHub Pages remains the public reference during the trial. The default
GitHub workflow still runs manually. Both deployments build the catalogue,
run the geometry and lighting checks, split the viewer bundles and stage
the same public files. Use a fresh checkout because the Ogmore build
regenerates its offline HTML and the staging tools retain old bundles.

## Publishing the trial

The [trial site](https://beyond-the-ruins-trial.pages.dev/) uses Pages
Direct Upload. No Git push publishes it. Run the build command below
on the test branch and upload the contents of `_build/pages` as a folder
or ZIP to that project. The ZIP must contain `index.html`, `404.html`
and `_headers` at its root. Do not upload the source checkout.

A [Direct Upload project](https://developers.cloudflare.com/pages/get-started/direct-upload/)
cannot switch to Git integration. If a separate Git-connected project
is approved later, use the following settings for a parallel trial.

| Setting | Value |
| --- | --- |
| Product | Pages |
| Production branch for the test site | `codex/cloudflare-pages` |
| Framework | None |
| Root directory | Repository root |
| Build command | `bash scripts/build-pages.sh cloudflare-trial` |
| Output directory | `_build/pages` |
| Node | As specified in `.node-version` |
| Preview branches | None |

The trial adds `X-Robots-Tag: noindex` and a root `404.html`. The URL is
public. The header asks search engines to skip it. The 404 page prevents
missing models and terrain files from returning the catalogue as HTML.
Leave the compressed UV payloads untouched. The viewer decompresses them.

## Check a deployment

From a clean checkout of the deployed commit, run the build command above.
Run `node scripts/cloudflare/verify.mjs --local` for a local check, then
`node scripts/cloudflare/verify.mjs https://PROJECT.pages.dev/` with the
actual hostname. The live check downloads the visitor files, about 140 MiB
before HTTP compression. It checks the guide and scene links, viewer hashes,
query strings across HTML redirects, response types, noindex and missing
routes. The Windows and Linux gzip headers can differ on court lighting
maps, so the check compares the decompressed pixels in those cases.

For the touch controls, set `SITE_URL` to the deployed URL and run
`node scripts/mobile-flight-test.mjs` with Edge installed. Also open an
illustrated chapter, follow its camera link and return to the guide.
Check video playback and Ogmore narration on the target devices.
Run `node castles/ogmore/threejs/tools/hosted-seek-test.mjs https://beyond-the-ruins-trial.pages.dev/`
to test play, seek, pause, resume and replay in Edge. When hosted audio
has no usable seek range, the player buffers a single MP3 on the first
seek. Starting a new chapter releases its temporary playback URL.

## Before changing the public address

Confirm the permanent hostname and release branch. Update the canonical
and sharing metadata, documentation, offline links, profiling defaults
and lighting report generator together. Regenerate the lighting report.
Keep the 404 page and remove the trial noindex rule on the public host.
Use `--allow-indexing` for the live check and confirm the final response
headers explicitly. Provide a path, query and fragment preserving handover
for existing github.io bookmarks. GitHub owns that hostname.

To abandon the trial, remove the test project when no longer needed.
No DNS change or GitHub Pages redeploy is needed during the trial.

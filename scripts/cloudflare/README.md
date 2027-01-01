# Publishing Beyond the Ruins

[Cloudflare Pages](https://beyond-the-ruins.pages.dev/) builds the site
from [the GitHub repository](https://github.com/smcqueen2/beyond-the-ruins).
A push or merge to `main` triggers a production build. Review changes
on a branch before merging. Check the commit and build result in the
Cloudflare dashboard after each release. If the build fails, the previous
deployment stays live.

| Cloudflare Pages setting | Value |
| --- | --- |
| Project | `beyond-the-ruins` |
| Production branch | `main` |
| Automatic production deployments | Enabled |
| Preview branches | None |
| Framework | None |
| Root directory | Repository root |
| Build command | `bash scripts/build-pages.sh` |
| Output directory | `_build/pages` |
| Node.js | Pinned in [`.node-version`](../../.node-version) |

## Build and check a release

Use a fresh checkout of the commit under test. The build compiles all three dedicated viewers from source under `_build/viewers` and stages only visitor files in `_build/pages`. It keeps previous output in timestamped folders inside `_build`. Review the [maintenance checklist](../../docs/operations.md) before releasing.

```bash
bash scripts/build-pages.sh
node scripts/cloudflare/verify.mjs https://beyond-the-ruins.pages.dev/
```

The build checks the catalogue, geometry, lighting, links, asset sizes and
viewer bundles. It stages the website with a root 404 page so a missing
model or terrain file returns a genuine error. The browser decompresses
the UV data itself. Do not add a gzip header to those files.

The live check downloads every asset, including all tour recordings. Run
`node scripts/cloudflare/verify.mjs --local` to see the total size in MiB
before HTTP compression. The live check covers
guide links, scene resources, response types, redirects, indexing headers
and missing routes. Some Linux and Windows gzip headers differ, so the
comparison checks the actual pixels in compressed court lighting maps.
To test a preview URL with indexing disabled, add `--preview`.

With Edge installed, run the following from the same checkout.

```bash
SITE_URL=https://beyond-the-ruins.pages.dev/ node scripts/map/test.mjs
SITE_URL=https://beyond-the-ruins.pages.dev/ node scripts/mobile-flight-test.mjs
node castles/ogmore/threejs/tools/hosted-seek-test.mjs https://beyond-the-ruins.pages.dev/
```

Follow a chapter link into a 3D tour and back. Check playback and seeking
on a phone. When a recording has no usable seek range, Ogmore buffers that
track on the first seek. A chapter change releases the temporary audio URL.

## Optional visitor statistics

Keep the Pages Web Analytics switch and automatic snippet injection **off**.
They run outside the site's visitor preference. In the owner's [Web Analytics
dashboard](https://dash.cloudflare.com/?to=/:account/web-analytics) use the
[manual JS snippet](https://developers.cloudflare.com/web-analytics/get-started/)
for `beyond-the-ruins.pages.dev`. Check the exact hostname, with no regional
exclusion. The [automatic free configuration](https://developers.cloudflare.com/speed/observatory/rum-beacon/)
can exclude the UK, EEA and Switzerland. Use only the **public site token**
from the manual snippet in [the loader](../../assets/analytics.js). Never use
an API token. The loader contains the public ID registered for this hostname.

On the first visit to a public page, a modal offers **Allow analytics** and
**No thanks**. Only Allow loads the manual script on that page. Escape
declines. The browser remembers either choice in `btr.analytics.v1` until
changed in **Analytics settings** in the footer or cleared with site data.
The privacy page itself never asks or reports. All pages work without consent.
Global Privacy Control, Do Not Track and blocked storage suppress the prompt
and reporting. The same rules apply worldwide. When changing the purpose or
provider, review the notice and change the preference key so an old choice
cannot authorise new collection. See [ICO guidance on consent](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-manage-consent-in-practice/).

The [UK statistical purposes exception](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/)
requires any third party receiving the measurements to use them solely to
help improve this site. Cloudflare has [analysed performance across sites](https://blog.cloudflare.com/inp-get-ready-for-the-new-core-web-vital/)
and its [self-serve terms](https://www.cloudflare.com/terms/) allow it to
use derived statistics. We have no assurance of exclusive use for this
site, so keep analytics off until the visitor opts in.

Run `node scripts/community/analytics-browser.mjs` after building. This
intercepts every request, including a simulated beacon. Before release check
that no automatic injection is configured. After owner publication test from
a UK connection in a fresh browser. Check that declining keeps analytics off
on subsequent pages. With a fresh profile, allow analytics and check that
reporting starts on that first page. Visit a castle, guide and 3D viewer.
Check that the manual script loads
only once per page and that Cloudflare accepts the reports. Inspect payloads
for search text and saved stops. Withdraw and repeat. Verify UK coverage in
the dashboard's country filter before drawing conclusions. The statistics
cover consenting page loads only. Use them to improve the site. Visits cannot
establish audience size, guided tour starts or completion rates.

## Google Search Console

The [ownership tag](analytics.mjs) belongs to the URL-prefix property
`https://beyond-the-ruins.pages.dev/`. Only a Cloudflare Pages build of
`main` on this project adds the tag to the homepage. Local, fork and branch
builds omit it. Keep it after verification. No Google script is needed.

After owner publication, confirm the exact tag in the live homepage source.
Use **HTML tag** in [Search Console](https://search.google.com/search-console)
to [verify ownership](https://support.google.com/webmasters/answer/9008080?hl=en).
Submit `sitemap.xml` under **Sitemaps** if missing and check that Google can
read it. The catalogue build already writes the sitemap and robots.txt.
Search Console counts Google search impressions and clicks separately from
opted-in visits.

## Previous addresses

The old [GitHub Pages address](https://smcqueen2.github.io/beyond-the-ruins/)
must stay enabled for bookmarks. Its [manual workflow](../../.github/workflows/pages.yml)
only publishes forwarding pages. Run it from `main` if the set of old
routes or the destination changes. Test the mapping locally with

```bash
node scripts/cloudflare/github-redirects.mjs
node scripts/cloudflare/github-redirects-test.mjs
```

GitHub serves small HTML pages. JavaScript replaces the old URL in browser
history and retains the query string and fragment. With scripting off,
the static fallback links to the corresponding page without those details.
A 404 handler forwards unlisted paths under the original project prefix.

The former Cloudflare trial is a separate Direct Upload project. The
[trial-redirect](trial-redirect/) folder contains its permanent redirect
rule and fallback page. Only upload that folder to `beyond-the-ruins-trial`.
Putting that rule on the main project would create a redirect loop.

After both forwarding sites are live, run
`node scripts/cloudflare/verify-redirects.mjs` with the generated
GitHub files still in place. Use `--github-only` or `--trial-only` to
check either address independently. Follow a bookmarked tour stop
in a browser to confirm the final chapter and fragment.

## Recovery

Use the production project's Deployments tab to roll back to a known
working deployment if needed. Correct or revert the source in GitHub
before the next push to `main`. Keep the permanent address and both
forwarding sites in place when rolling back a content release.

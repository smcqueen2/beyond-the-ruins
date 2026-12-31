# Maintaining the public collection

The maintainer reviews every merge. Ordinary contributions need a fork, no secrets and no hosting account. Keep private billing details, recovery material and moderation records off GitHub.

## Before approving a run or merge

1. Read the proposed changes, including hidden configuration, lockfiles, binary replacements, links and build scripts. Review each subsequent push. Never run an untrusted branch in a workspace containing credentials. Never elevate a fork job. Use standard public Linux runners with read-only permissions, reviewed actions pinned to commits and no shared caches or PR deployment credentials.
2. Reject paid services, secrets, new executable content in site records, server functions, remote model resources and unexpected network endpoints. Review the dependency graph and GitHub security alerts. Treat generated bundles as code. Investigate findings at source, record the disposition and rerun checks. Keep the [private reporting route](../SECURITY.md) available.
3. Confirm the [rights record](rights.md), local sensitivities, feature-level evidence, historical period and AI disclosure. Test the affected journey and alternate inputs. Compare key views at the same camera and lighting. Request changes if a model suggests unwarranted certainty.
4. Require an up-to-date branch with green `historical-confidence` and `publish-check` from GitHub Actions and resolved conversations. Keep the branch ruleset active for all actors. The only writer is the owner, who can also squash their own checked PRs. Do not enable automatic merge or a bypass. If a second writer is proposed, review this arrangement first.
5. Before launch, check account MFA, recovery options, GitHub application scope, deployment environments, outgoing links, permission for historic media and the free-service boundaries below. Close outstanding release blockers privately before promotion.

## Reproduce a release

Use the Node release in `.node-version`. Use Chrome via `$env:CHANNEL='chrome'` in PowerShell or `export CHANNEL=chrome` in a Linux shell. Without that setting browser checks use Edge.

```sh
npm run setup
npm run build
node scripts/community/audit.mjs --current
node scripts/readers/test.mjs
node scripts/community/browser.mjs
node scripts/community/samples.mjs
node scripts/community/browser.mjs _build/samples
node scripts/heritage/test.mjs --browser
```

The build runs the local checks, rebuilds the dedicated bundles, checks shared geometry and lighting, prepares readers and drafts a separate set of GitHub redirects. The public files are only in `_build/pages`. The fictional examples are excluded. Run `npm run dev` and use the printed URL for a human check. Set `SITE_URL` to the same address when running the map or mobile flight tests. Keep an offline copy of irreplaceable project sources and large releases.

## Local build history

Each checkout keeps the current output and one previous successful build per group. A full build stages the site, viewers and redirects together. Only after the final redirect test passes does it replace the current set. A failed generation leaves both successful sets alone. Allow room for the temporary build while it runs.

| Command | Previous successful output |
|---|---|
| `npm run build`, `npm run dev` and full Welsh tour previews | `_build/.history/pages/previous/` contains `pages`, `viewers` and `github-redirects` |
| `node scripts/community/samples.mjs` | `_build/.history/samples/previous/` contains `samples` and `sample-sources` |
| Individual community site previews and bakes | `_build/.history/preview-<id>/previous/preview-<id>/` |

To inspect the last website, serve `_build/.history/pages/previous/pages` locally. Keep the whole history folder outside any upload. The first run sets aside existing output under `unverified` in the group's history. Older timestamped folders are left for manual review. The [optional gallery](../scripts/living/README.md#local-review) stays outside the published site.

If a checksum fails, inspect and save the local edits before replacing anything. After a forced stop, check that no build is running. An abandoned `build-*` folder holds temporary output. A leftover `switch` folder can contain a partially moved set. Preserve it and compare the current, previous and interrupted files against `state.json` before proceeding. If in doubt, keep that checkout for recovery and build in a clean one.

## Keep operation free

- Keep the repository public. Use [standard GitHub Actions runners](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Verify zero paid usage with hard stops for Actions, Packages, LFS, Codespaces and AI products in [personal budgets](https://github.com/settings/billing/budgets). Confirm included usage notifications. Do not use LFS, paid add-ons, project-funded AI, external storage or normal PR artifact uploads.
- Check the [Cloudflare Free limits](https://developers.cloudflare.com/pages/platform/limits/) and [static pricing](https://developers.cloudflare.com/pages/functions/pricing/). Use the free hostname, only static Pages, no Functions, Workers, database, paid storage, bindings or paid preview service. Inspect production and preview settings, plans, subscriptions, payment methods and billable usage privately. Alerts alone do not block charges. If exposure cannot be blocked, pause promotion and isolate the project on free accounts without billing details. Test both legacy hosts before a switch.
- Check current monthly build totals across the account before release. Run `node scripts/community/limits.mjs 120` with the actual count. At 350 of 500 builds review usage. At 425 batch changes. At 450 defer nonessential releases. Do not upgrade a service to complete a build. The package check enforces 20,000 files and 25 MiB per file. Recheck provider terms if limits change.
- Any paid change needs explicit prior owner approval including service, price, maximum exposure, renewal and cancellation. If a quota is exhausted leave the previous deployment in place.

## Release, recovery and moderation

Only the owner merges. A merge to `main` automatically builds on Cloudflare. Confirm the exact revision there. Use the [deployment and bookmark instructions](../scripts/cloudflare/README.md) to verify production, both redirect sites, query strings, fragments, mobile navigation, playback, real 404s and keyboard operation. The manual GitHub Pages job is solely for changed bookmark routes. Restrict it to the main branch in the github-pages environment. Enable repository SHA enforcement once the pinned workflows have landed.

Once the code of conduct, reporting routes and issue templates are visible on the default branch, verify the links while signed out. Enable Discussions when the owner can moderate them. Keep concrete changes in Issues and PRs, direct private matters to the reporting routes and use the [starter tasks](starter-tasks.md) for newcomers.

If a release fails, pause merges, roll back in Cloudflare to a known good deployment, verify the public URLs, then correct or revert the source by PR. If integrity is in doubt, suspend deployments, revoke affected permissions and rotate exposed credentials privately. Never put confidential details in an issue.

Triage security notices as they arrive, review contributions and moderation weekly, check quotas and billing monthly and recheck licences, access, recovery options and contributor instructions quarterly. Follow [community standards](../CODE_OF_CONDUCT.md) when moderating. Honour requests to withhold sensitive site details, obtain permission for public contributor credits and keep evidence of takedown requests private.

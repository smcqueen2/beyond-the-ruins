# Ownership and future publication

The public GitHub repository contains the source for [Beyond the Ruins](https://beyond-the-ruins.pages.dev/). Cloudflare Pages hosts the website. The [deployment guide](../scripts/cloudflare/README.md) covers publication and verification. The site has no dependency on the stepping-stones application, its deployment or its credentials. Ogmore’s reconstruction files live under `castles/ogmore`. A new castle can follow the same structure with its own survey, evidence, dates and artwork. [Contribution guide](../CONTRIBUTING.md)

## When an organisation is chosen

1. Decide on the organisation handle and check its availability. The repository name can remain separate from the organisation name.
2. Confirm who will manage the Cloudflare Pages project. If the public address changes, update the canonical URL and social preview in `index.html`, the offline links and the guidance for contributors. Check the deployment at the chosen address after transfer.
3. Transfer the repository with its history and releases after checking the destination permissions. Update the local origin, the site and release links in the root README and any external references.
4. Confirm repository and website access, tags, downloadable assets and checksums. Review credits, conjectural details and rights before publishing new material.
5. Keep deployment and public media explicitly scoped. A web preview and poster can be published independently of the construction sources and archival master.

## Release inventory

The initial Ogmore release pairs the packed scene with a versioned source tree. The review MP4, full-resolution gate study, storyboard and selected stills live with the sources. The full-resolution film is a later delivery. Add it only after verifying both 960-frame encodes, recording the file sizes and hashes, and checking the gate transition. Do not add render directories or work-in-progress files to Git.

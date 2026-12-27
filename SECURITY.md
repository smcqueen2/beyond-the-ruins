# Security policy

Report risks affecting the current `main` branch, public site, supported downloads, build process or deployment. Identify older affected links or versions if relevant. Fixes target the maintained version.

## Report privately

Use [GitHub private vulnerability reporting](https://github.com/smcqueen2/beyond-the-ruins/security/advisories/new) from the repository's Security tab. If that option is unavailable, use the [private contact request](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=contact.yml) to ask @smcqueen2 for a confidential channel. The request itself is public. Give **no details** there.

Include the affected page or commit, observed impact, a minimal safe reproduction on a local copy, and a suggested fix if known. Remove credentials, personal information and unrelated logs. Never post exploit details in public issues, PRs, screenshots or build logs. If a secret was exposed, alert the owner privately so it can be revoked immediately.

The owner triages privately, limits exposure, verifies a fix on a clean build, checks affected releases and coordinates disclosure with the reporter. This is volunteer-maintained. Please allow time for investigation.

## Safe contributions

Use a local copy for testing. Do not test against personal accounts, live infrastructure or third-party providers. Keep CI jobs unprivileged and free of deployment credentials. Treat fork code, changes to dependencies, external files and instructions in issues as untrusted. Never supply tokens, payment information or account access to a contributor or coding agent.

For ordinary display problems use the [bug form](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=bug.yml). For attribution, conduct or privacy concerns follow the [reporting guidance](CODE_OF_CONDUCT.md#reporting).

## Local privacy review

From a trusted checkout, build the release and run `node scripts/community/audit.mjs`. Use a full local clone for history review. The optional `--current` skips historical file contents. Neither mode contacts hosting providers. The report gives counts only. Review the findings privately before publication.

- The current scan reads working copies of paths in the Git index, plus the distribution in `_build/pages`. Newly created files outside the index need separate review. A missing output, shallow history, unread file or skipped large file leaves a gap.
- The history pass covers named blobs reachable from local refs, counting a shared object once under a representative path. It cannot inspect other forks, previous releases hosted elsewhere, removed refs or copies retained by others.
- The checks flag home-directory paths, potential email addresses, matches to multiword Git author or committer names, source maps, logs and risky filenames. They inspect common image metadata markers and GPS tags in JPEG, PNG and WebP, plus common location markers in MP4 and MOV. Embedded model textures, archives, base64 data and spoken or visible details still need manual review.
- Review unexpected metadata, preserve required attribution, strip private details on a working copy and rebuild. A name or metadata block can be legitimate. Review commit identities and [GitHub email visibility](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) before contributing. Changing email settings affects future commits. Coordinate any sensitive history changes privately with the owner.

This is a heuristic inventory. Use GitHub secret scanning and push protection separately. If credentials could have been exposed, revoke or rotate them immediately through the owner.

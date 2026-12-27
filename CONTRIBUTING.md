# Contributing to Beyond the Ruins

Help document a building in your community, whether it still stands, survives in fragments or is known from historical records. A single reliable correction is valuable. Start with [the learning guide](docs/learn.md) or [twelve starter tasks](docs/starter-tasks.md). Everyone follows our [community standards](CODE_OF_CONDUCT.md).

## Contribute without installing anything

Search [the collection](https://beyond-the-ruins.pages.dev/#explore) and [issues](https://github.com/smcqueen2/beyond-the-ruins/issues) first. [Suggest a site](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=propose.yml), [correct a guide](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=correction.yml), [offer media](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=media.yml) or [report a bug](https://github.com/smcqueen2/beyond-the-ruins/issues/new?template=bug.yml). Include a public source, what it supports and where the evidence ends. Use [private security reporting](SECURITY.md) for sensitive findings.

## Write a guide or add a site

1. Fork the repo and branch from `main`. With Node.js 24 installed, run `npm run setup` then `npm run dev`. See [first setup](docs/learn.md#your-first-local-change).
2. For a small edit go straight to the [guide source map](docs/learn.md#find-the-source-for-an-existing-guide). Preserve heading keys, citations and existing bookmarks. For a new place, agree the scope and a unique, stable lower-case id in a proposal before substantial work.
3. Run `npm run site:new -- site-id`, replacing `site-id` with your chosen id. Fill in `sites/<id>/site.json` using [authoring](docs/authoring.md). Remove sample data. Add local names and context, cite the period shown, distinguish modern conditions from interpretation and explain uncertain or approximate locations. Omit sensitive coordinates.
4. A sourced entry with a confidence note is enough. Optionally add `guide.md`, then `scene.json` or a credited model. Set `planned` for an outline, `researching` during evidence gathering and `in-progress` while developing a model. Reserve `ready` for a tested reconstruction with a guide.
5. Use `npm run site:preview -- site-id` while drafting. Replace or omit the example guide and scene, remove the `draft` field when ready, then run `npm run site:check -- site-id`. Check the landing page and all available destinations. Follow the [review checklist](#open-a-pull-request) before submission.

## Historical confidence

Every entry needs at least one note describing what is known about the ruin. A note’s `feature` identifies the particular claim, its `level` classifies it, and its `basis` explains the evidence or interpretive decision in plain language. Its `sources` list contains titled links that visitors can follow.

| `level` | When to use it |
| --- | --- |
| `documented` | A surviving feature, archaeological survey or historical record directly supports the claim. Cite that source. |
| `inferred` | Partial evidence or a comparable building supports an interpretation. Cite the evidence or comparison and explain the reasoning. |
| `speculative` | Evidence for the depicted feature is insufficient and the reconstruction makes an artistic choice. Explain the gap and cite relevant context or project notes where available. Use `sources: []` when there is no relevant reference. |

Classify individual claims. For example, record a surviving keep footprint as documented and its reconstructed roof as a separate inferred or speculative feature. Before moving a reconstruction to `ready`, cover the major visible features and material assumptions in the viewer, film or render. Record which decisions used AI assistance in the accompanying evidence notes. [London Charter · Documentation](https://www.london-charter.org/documentation.html)

Reviewers check the cited material against each claim. A valid link by itself is insufficient.

## Photos, evidence and rights

Use a real, optimised photograph of the present-day building with descriptive alternative text, or set `image: null`. Provide creator, title, original source, exact licence, version and changes. See [rights and permissions](docs/rights.md) before uploading anything. In new site folders keep asset records in `site.json`. For existing Welsh entries match [catalogue credits](assets/ruins.js) with [the register](docs/rights.json) and preserve [location sources](docs/ruin-locations.md).

You retain ownership and agree to license your own eligible code under [MIT](LICENSE) and original creative work under [CC BY-SA 4.0](LICENSE-CONTENT.md). Identify third-party material separately. Keep unidentified or restricted assets out of public submissions.

## Reconstruct a building

Start with the [examples](examples/) and [site authoring guide](docs/authoring.md). Choose a single documented feature, state the period, establish scale and compare surviving and reconstructed views. Keep large Blender masters and render directories out of Git. For deeper work see the [Ogmore reconstruction guide](docs/realism/README.md), [Coity and Newcastle studies](docs/realism/studies.md) and [feature brief](docs/realism/brief.md). Preserve the evidence notes and source units for each study. The [shared Welsh viewer](scripts/wards/README.md) has separate terrain, route and lighting requirements.

## Guided experiences

Welcome visitors to a specific place and time. Introduce the occupants and distinguish ownership from who might actually have been present. Start with a detail visitors can spot and give them something to try. At each stop, explain one feature and link its evidence. Finish with a reflection, replay, free exploration, sources and a way back to all ruins.

Keep movement optional and respect reduced motion. Give controls keyboard names, test portrait and landscape and supply text for speech. For Ogmore, check [the written and spoken versions](castles/ogmore/threejs/README.md) alongside recordings, timings and sources. Obtain permission before contributing a recorded voice.

## Open a pull request

- Keep one focused change per branch. Run `npm run check` and for publication changes `npm run build`. Include the exact results and anything untested.
- Check List and Map where applicable, filters, keyboard focus, the landing page, historical confidence notes, photo credit or placeholder, source links and guide-to-viewer return. Include phone and desktop screenshots for visible changes. State browser, viewport and whether testing used a device or emulation.
- Review `git status` and `git diff`. Commit only intended sources and required assets. Push your branch to your fork, open a PR against upstream `main`, link the issue and describe evidence, rights, uncertainties and checks. Respond to feedback on the same branch.
- AI assistance is welcome. Name the tools, describe their role, and explain who verified sources, rights and behaviour. A person is responsible for the submission. Never send private data to tools. See [agent instructions](AGENTS.md).
- The [owner](GOVERNANCE.md) reviews and merges contributions and handles publication. Keep changes free to run. No contributor needs deployment credentials or payment details.

# From 3D preview to guided tour

[All 21 castles before and after](openings.md) · [Building details](masonry.md) · [Landscapes and light](setting.md) · [Households and sources](households.md)

Compare against [Ogmore](../../../castles/ogmore/threejs/README.md) in the same browser, aspect ratio, motion preference and input mode. Use the original viewer at `a9187c0` for before and after comparisons. Ogmore sets the standard for legibility, detail and exploration. Each site has its own surviving fabric, date, evidence and unanswered questions.

The baseline has 20 previews and one more castle, Dolbadarn, with the same split viewer despite a ready badge. These 21 castles have 250 numbered stops and 861 chapter source links, counting repeated references. Keep the 28 founding experiences and Newport's tidal tour intact.

![From left to right, the previous Dolbadarn viewer, the new Dolbadarn opening and the existing Ogmore tour](screens/reference.webp)

From left to right, **Dolbadarn before**, **Dolbadarn today** and **Ogmore today**. These are browser renders at 390 × 844 with reduced motion, the default lighting and emulated touch. The new introduction starts at the foot of the round tower. The former opening view is still the first numbered stop.

## Acceptance criteria for each castle

| Check | What the reviewer should see |
| --- | --- |
| First impression | A full-window canvas frames a recognisable surviving feature. A short introduction names it and invites the visitor into the site's own period. The tour card, navigation and tools leave the subject visible on desktop and phone. |
| Guided exploration | Step into the reconstruction, follow the complete sequence, revisit a stop by URL or plan, and compare eras at a fixed viewpoint. Travelling can be skipped. Free flight starts from the chosen view, hides comparison controls and returns to the same stop. End with reflection, replay, exploration, sources and a route home. |
| Architecture | Inspect a close, oblique and wide view. Stone courses, cut edges, wood grain, roof pitch, shadow and contact with the ground read at human scale. Flag floating pieces, blocking geometry, conspicuous repetition, z-fighting, implausible light and unintentional gaps. Preserve documented differences and uncertainty. |
| Setting | The topography, approach and relationship to water or land make sense in the site's evidence. Check the horizon, shore, vegetation, paths and wall bases in both eras and more than one light. No vegetation through buildings or across the visitor's sightline. |
| People | At least three optional, clearly imagined encounters tied to a place and activity. Check faces, clothing, hands, scale, feet, tools and framing. Residents leave when disabled or in the present. Pause and reduced motion work. |
| Interpretation | Each chapter has an identifiable subject, matching camera and transcript, working source links and access to confidence notes. Keep the original keys and distinguish surviving evidence from inferred reconstructions and imagined lives. Test local speech and the silent reading alternative. |
| Sound and motion | The guided tour starts with music selected and, unless reduced motion is requested, movement enabled. A first tap on mute stays quiet even when the browser blocks autoplay. Check mute through stops and replay, independent narration, and silent entry and reset in free flight. |
| Access and resilience | Check keyboard, touch portrait and landscape, focus, resizing, reduced motion, lighter graphics, no WebGL and a script-free reader. Keep textures and people local, retain credits, and verify requests, missing files, console errors, first-frame behaviour and the size of the build. |
| Decision | Require site checks, browser evidence and an inspectable before/after record. Passing code checks alone cannot certify visual or historical parity. Record residual issues, real-device coverage and human review separately. |

## Scope

[Site evidence and model notes for each castle](../../../scripts/reconstructions/README.md)

Abergavenny, Aberystwyth, Beaumaris, Caernarfon, Caerphilly, Carew, Conwy, Castell Dinas Brân, Dolbadarn, Dryslwyn, Ewloe, Holt, Llandovery, Llansteffan, Llawhaden, Loughor, Newcastle Emlyn, Oystermouth, Pembroke, Tretower and Weobley.

## Inspect a tour

From the project root, use Node.js 24 and run `npm run setup`, then `npm run site:preview -- dolbadarn`. Follow the printed address and choose **Take the 3D tour**. Repeat with a different site id to inspect another castle.

1. At Dolbadarn, find the upper entrance from below. Step back to around 1260 and look for the two lakes. Select **All stops** and choose **A roof across the ridge**. Check the basket, fire and benches in the household scene. Switch to today while keeping the same eye position.
2. Open **Sources** and follow the illustrated guide link. Its introduction and numbered stops should match the viewer. Return through the link beneath a stop. Try the controls in portrait and landscape with reduced motion enabled.
3. At Oystermouth, compare the two hollows beside the gate with the proposed towers. Read the uncertainty in the evidence. At Pembroke, inspect the openings above the Wogan doorway. Follow the windows along the millpond at Carew and check how much of the glazing changes.
4. Try **Free flight**. Look back from the opposite side, switch lighting, and return to the tour. Finish the last stop and test replay and the link back to the homepage. Try the lighter graphics link from settings on a slower device.
5. Use the speaker to mute the [existing folk music](../../../scripts/living/sound.md). Choose **Listen** and check that you can still hear the guide if your device has a local English voice. The separate ambience option in Settings follows the household in the reconstruction.

## Verification

| Test | Result on the draft branch |
| --- | --- |
| Node.js 24.22.3 | `npm run check`, `npm run build` and `node scripts/check-rights.mjs` passed. The local production build has 983 files totalling 353,558,030 bytes. The largest file is 22,036,716 bytes. Existing module-type and material-map warnings in the founding builds remain. |
| Site folders | All 22 passed `npm run site:check`, their generators’ `--check` and a loopback `npm run site:preview` inspection. The catalogue has 50 ready entries with destinations. |
| Existing experiences | `node scripts/readers/test.mjs` passed for 27 illustrated guides. `node scripts/community/browser.mjs` verified 28 bookmark pairs, all 22 site folders and the offline map. The separate `_build/samples` run passed seven mixed publication fixtures. |
| Tour controls | `node scripts/heritage/test.mjs --browser` and `node scripts/heritage/tour/controls-test.mjs` passed. `node scripts/heritage/newport/review.mjs` checked [Newport’s city and bridges](../newport/README.md), linked introduction, boat, tide, plan and [all four visits](households.md#checking-the-existing-newport-tour) at 1440 × 900, 390 × 844 and 844 × 390. |
| Newport traffic | `node scripts/heritage/newport/city-test.mjs` checked 148 vehicles and 86 entries and exits at Old Green in each graphics mode. In the lighter desktop viewer we compared frames of the [roundabout](../newport/old-green.webp) under reduced motion, during playback and after pausing. Only playback changed the view. |
| Default music and motion | `node scripts/living/sound-browser-test.mjs --defaults` passed for all 50 destinations, both with and without `--phone`. The tests checked the browser audio path and mute at 1280 × 800 and 390 × 844. In all 22 site tours, the camera moved on the first journey and the music stayed muted after Skip. The phone test used lighter graphics and blocked autoplay until a tap. |
| Screen review | `node scripts/reconstructions/review.mjs` captured 1,052 views for the 263 numbered stops at both sizes, including Newport. No blank frames or identical pairs in the 21 upgrades. The [local comparison tool](../../../scripts/reconstructions/README.md#rebuild-and-review) passed its keyboard, citation and deep link tests at 1366, 390 and 320 pixels wide. |

All 21 sites now use the full tour and have a tour destination in the branch catalogue. Newport retains its river activities. The final Edge sweep covered both eras of the 250 numbered stops at 1280 × 800 and 390 × 844, the end and replay, free flight and the lighter viewer. The mobile checks use emulated touch. The [household review](households.md) covers all 71 visits at two sizes. The [landscape review](setting.md) records the remaining limitations from high overhead.

The comparison now waits for nearby residents to finish loading. We compared two runs of the same build across all 1,052 frames. Seven changed, all in the reconstruction. We inspected the differences at Dolbadarn, Holt, Llandovery, Loughor and Tretower. All seven now show the fully dressed figures. The remaining 1,045 frames matched byte for byte, including all 52 Newport views. The review also checks that the household disappears in the present. This extra wait applies only to the screenshot tool.

The median time from navigation to visible controls for the 21 upgrades was 3.58 seconds at desktop size and 3.32 seconds at phone size in the Windows loopback run that checked the portraits. The first site, Abergavenny, took 16.05 and 13.24 seconds respectively. An earlier run with concurrent browser checks took over 20 seconds on the first site. The catalogue test reports loads over 12 seconds and allows up to 60 seconds for graphics to start. The loading screen links to lighter graphics and the illustrated guide. These figures do not predict physical phone performance or network speed.

The opening approaches and 36 additional outdoor journeys use camera paths checked against both phases of the model. All 36 new links passed an in-motion test at 640 × 384 in the lighter viewer. Five of them also passed at full detail in both directions at Dolbadarn, Carew and Holt. We inspected 230 frames from these trips at 2× and 4× speed. Changes of era in lighter graphics switch at the midpoint. The remaining transitions fade to avoid travelling through walls, across missing floors or through a sharp turn. Press **Skip** during a move or choose **Skip camera journeys** in settings.

The 861 references in the 250 numbered chapters point to 301 distinct URLs. The guide and viewer keep the same text, chapter ids, source links and imagined visits. Each new introduction links to the relevant confidence note. We checked these against the project records. We have not independently verified every external source. The proposed gate towers at Oystermouth, the hall at Caernarfon and the hearth at Ewloe are examples where uncertainty matters.

The [browser controls test](../../../scripts/heritage/tour/controls-test.mjs) exercises local voice selection, silent reading, reduced motion, keyboard focus, short displays and unsupported WebGL. A local English voice started and stopped in Edge. Other devices may offer only timed reading. The [playback test](../../../scripts/heritage/tour/listen-test.mjs) uses simulated speech errors, late voice availability and interrupted playback.

### Limits and owner review

- The four reused character models and the surface scans retain their [notices and credits](households.md#implementation-and-verification). Clothing and gestures recur. The sixteenth-century scenes need particular attention. No external models, voices, photographs or recordings were added.
- Realistic styling can make a conjectural wall or roof look certain. Compare the interpretation with the referenced record and the site’s confidence notes. High viewpoints can reveal the edge of a bank or a simplified water margin. Some surviving details, such as Pembroke’s dome, vary little between periods.
- Compare startup, battery use, voice playback, gestures and the speed of the camera moves on a physical phone. Check screen reader behaviour separately. The WebGL tests ran on this computer and the phone views use emulation.

AI-assisted implementation and review by Codex. Owner review of the visual result, historical interpretation, rights and physical phone behaviour is outstanding. No publication is part of this review.

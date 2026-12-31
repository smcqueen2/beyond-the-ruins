# From 3D preview to guided tour

[Building details and close-ups](masonry.md) · [Landscape and light comparisons](setting.md) · [Household encounters and sources](households.md)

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
| Access and resilience | Check keyboard, touch portrait and landscape, focus, resizing, reduced motion, lighter graphics, no WebGL and a script-free reader. Keep textures and people local, retain credits, and verify requests, missing files, console errors, first-frame behaviour and the size of the build. |
| Decision | Require site checks, browser evidence and an inspectable before/after record. Passing code checks alone cannot certify visual or historical parity. Record residual issues, real-device coverage and human review separately. |

## Scope

[Site evidence and model notes for each castle](../../../scripts/reconstructions/README.md)

Abergavenny, Aberystwyth, Beaumaris, Caernarfon, Caerphilly, Carew, Conwy, Castell Dinas Brân, Dolbadarn, Dryslwyn, Ewloe, Holt, Llandovery, Llansteffan, Llawhaden, Loughor, Newcastle Emlyn, Oystermouth, Pembroke, Tretower and Weobley.

## Review status

All 21 sites now use the full tour and have a tour destination in the branch catalogue. Newport retains its river activities. The first Edge sweep covered both eras of the 250 numbered stops at 1280 × 800 and 390 × 844, the end and replay, free flight and the lighter viewer. The mobile checks use emulated touch. The [household review](households.md) covers all 71 visits at two sizes. The [landscape review](setting.md) records the remaining limitations from high overhead.

The opening approaches and 36 additional outdoor journeys use camera paths checked against both phases of the model. The remaining transitions fade to avoid moving through walls, across missing floors or through a sharp turn. Press **Skip** during a move or choose instant transitions in settings.

The original research and the individual guides remain the basis of each tour. Local device speech varies by browser. Timed reading works without a voice. The [browser controls test](../../../scripts/heritage/tour/controls-test.mjs) exercises the voice selection, silent reading, reduced motion, keyboard focus, very short displays and unsupported WebGL.

AI-assisted implementation and review by Codex. Owner review of the visual result, historical interpretation, rights and physical phone behaviour is outstanding. No publication is part of this review.

# The falcon on the glove

The nine keepers are invented members of the households at Chepstow,
Denbigh, Dinefwr, Harlech, Laugharne, Llanblethian, Ogmore, Raglan and
White Castle. A falcon at a particular spot, the colours of the keeper's
clothes and each [short incident](falconry.mjs) are artistic choices.
These scenes make no claim about the ownership of birds at those sites.

## Reference points

A [Psalter-Hours at the Morgan Library, M.729 fol. 10r](https://ica.themorgan.org/manuscript/page/12/128492)
shows a bird held on the left glove, with the keeper managing the straps
in the other hand. The [Morgan Psalter, M.106 fol. 3r](https://ica.themorgan.org/manuscript/page/5/77044)
gives a second example of the raised fist. These informed the pose.
The [RSPB peregrine profile](https://www.rspb.org.uk/birds-and-wildlife/peregrine-falcon/)
informed the dark cap, cheek marks, eye rings and yellow feet.
The markings are deliberately a little larger than life to read in the
lightweight model.

[Ubisoft Saguenay's account of animating birds](https://saguenay.ubisoft.com/en/one-of-ubisoft-saguenays-well-kept-secrets/)
provided a game animation benchmark. Review the still silhouette first.
Then watch the head move separately from the breast before the wings
rise and settle. The feet should remain on the glove through each motion.
No game assets, images, recordings or animation data were taken from
these references.

## Fit and review

The [procedural peregrine](falcon.js) reuses the horse sculpting tools,
including the fibre map and the skinned draw shared with its own straps.
The breast and cap use coloured cross sections. The folded wings have
separate overlapping flight feathers and short shoulder feathers.
A second set of texture coordinates gives the breast its markings and
the flight feathers a lighter central shaft with fine barbs. All nine
birds share the same small generated pattern. Compact models keep
their markings in the geometry and skip this texture.
The eye, bill, tail and shoulder joints share the viewer clock. The two
wrists lift together, keeping the end of the leathers in the right hand.
The bird can look around, blink and ruffle its feathers. It stays on
the glove throughout the encounter.

Select **Falconry** in the [local gallery](http://127.0.0.1:8795/life/).
At Ogmore the riding party remains in view. At Dinefwr inspect the
talons and the folds at the cuff. Try both normal and lightweight
rendering and use the motion control to pause and inspect the pose.
Run `node scripts/living/falcon-test.mjs` to check the fit alongside
the [other cast checks](README.md).

Codex assisted with the original geometry, animation, placement and
tests. The keeper uses the existing Ogmore portrait library and its
[asset credits](people.md). No additional downloads are required.

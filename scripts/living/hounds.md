# The yard dogs

The dogs, coats, collars and incidents in these twelve studies are
invented. A dog here is a suggestion of everyday life. There is no
claim that any of these individual dogs lived at the sites.

## Visual references

The Morgan Library's copy of Gaston Phébus's *Livre de la chasse*
shows [huntsmen attending to dogs](https://ica.themorgan.org/manuscript/page/2/77121)
and [a group of hounds at rest](https://ica.themorgan.org/manuscript/page/17/77121).
It is a French manuscript of about 1406–07. The variety in ear shapes,
builds and collars informed the designs. The
[Royal Kennel Club greyhound profile](https://www.royalkennelclub.com/breed-standards/hound/greyhound/)
helped with a modern anatomical reference for the long head, deep
chest and shape of the hindquarters. The dogs are deliberately mixed
and do not represent registered breeds.

Two useful benchmarks for animal movement in games are the animators'
accounts of working with dogs and horses at
[CD Projekt Red](https://www.cdprojektred.com/en/blog/186/capturing-movement-performance-and-motion-capture-transcript-included)
and [Naughty Dog](https://www.naughtydog.com/podcasts/thelastofus/en/ep-05).
Watch the transfer of weight as a paw leaves the ground and the short
delay between an ear moving and the dog settling back into its stance.
These are visual review goals. No game models, images, recordings,
scans or motion data were imported.

## What to inspect

[Hounds in the local gallery](http://127.0.0.1:8795/life/?activity=hounds)
takes you down to the dogs' eye level. At Dolforwyn a dog listens to
the yard with one paw lifted. Look for the shorter, heavier dog by the
bread at Dolwyddelan and the brindled coat at Pennard. Use Compare to
see which people and animals the new scenes add to the restored court.

The [individual coats](hounds.mjs) and [procedural model](hound.js)
use the existing horse mesh builder and its directional fibre texture.
The chest, neck and muzzle follow separate cross sections. Limb rings
blend from the body towards the elbows, hocks and paws. The four feet
sample the ground. A second draw supplies soft shadow patches shared
with the poultry system. The dog stays in a small area and can look
around, listen, lift a paw, scent the air and pant. It cannot follow the
visitor or navigate the court.

Run `node scripts/living/hound-test.mjs` to inspect both detail levels
on an uneven test slope. The test checks the geometry, three planted
paws, a fourth paw that can lift, body bounds, moving joints and pose
replay. The [clearance suite](clearance-test.mjs) separately checks
placement in the twelve castle models with conservative bounds.
These checks cannot establish the appearance of every pose against
grass, loose pebbles and passing people. Review the individual views.

Codex assisted with original modelling, art direction, animation,
placement and testing. The dogs add no external assets or services.

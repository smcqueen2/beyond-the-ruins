# Daily life at the castles

This is an artistic layer for the restored views of all 28 Welsh studies.
The original guided chapters and present-day remains are unchanged.
Each study has a cast, a palette, a set of working positions and routes.
These are fictional people. No names, family arms, historic portraits or
documented conversations are implied.

The speaker beside Settings turns on [folk music and courtyard sounds](sound.md)
in any of the 28 hosted tours. Use Settings to balance the layers. The anvil
follows the smith’s hammer and horses call occasionally while the scene moves.

## Review images

Both pairs show the same restored camera with the original cast on the
left (`life=off`) and the additional household on the right. The captures
use Microsoft Edge with reduced motion. They are review files only.

- [Ogmore gate and falconer](../../docs/realism/Ogmore-household-desktop-pair.webp)
  at `#daily-life` uses the gallery crop from a 1400 × 880 desktop viewport.
- [Flint rider and groom](../../docs/realism/Flint-household-phone-pair.webp)
  at `#daily-meeting` shows the full 390 × 844 touch viewport in emulation.

## Local review

Use a clean checkout with Node 24. After `npm run setup`, `npm run check`
and `npm run build`, run the following from the project root.

```sh
node scripts/living/preview.mjs
node --input-type=module -e "import {serve} from './scripts/community/server.mjs'; await serve('_build/pages',8795)"
```

Open [the local index](http://127.0.0.1:8795/life/). The tiles use the
existing entrances until you generate new stills. For optional matching
stills run these in another terminal while the local server is running.

```sh
node scripts/living/plates.mjs --activities
node scripts/living/plates.mjs --activities --before
node scripts/living/preview.mjs
```

With `--activities` the camera follows the selected activity as you
filter the gallery. Try **At work** for a close view of one craft at
each castle. There are 291 matched views including ten workshops from two angles,
five carriage interiors, five greetings at the door, seven carters,
seven stable attendants, ten pack handlers,
seven cooking scenes from two angles, twelve hounds, nine falconers, 28 deliveries,
three market exchanges, 28 portraits, six garden plots, eleven meetings with riders and eleven
patrols seen both from the side and from the saddle. The remaining
stops have direct links on the cards, for 332 camera positions in all.
Omit that option for a quicker preview with one pair of
pictures per castle. When the extra pair is absent, the heading opens
the activity and the image opens the scene it depicts.

The capture script needs local Microsoft Edge with WebGL and the existing
Ogmore Playwright Core and Sharp dependencies. The gallery and stills
appear in `_build/pages/life/` on demand. A successful rebuild moves the
local gallery to `_build/.history/pages/gallery/` to keep it out of the public
site. Run `node scripts/living/preview.mjs` again to restore the stills and
refresh the index. The server binds to this machine's loopback interface.

- Choose **Compare** on a picture to slide between the original cast and
  the expanded cast in the same restored view. Drag the divider or use
  the arrow keys. Previous and Next stay within the filtered castles.
  **Explore in 3D** opens that scene with everyone present.
- Visit [Workshops](http://127.0.0.1:8795/life/?activity=workshops) to
  see four masons, three carpenters and three coopers at their benches.
  [Under the mallet](http://127.0.0.1:8795/life/?activity=under-the-mallet)
  brings you closer. Watch flakes lift from the stone at Llanblethian,
  find the spare pegs at Skenfrith or look inside the pail at Castell y Bere.
- Start with [Cooking](http://127.0.0.1:8795/life/?activity=cooking) for
  seven households making different meals. At Kidwelly a cook lifts the
  spoon as the carriage arrives. At Coity, look past the fire to the barn
  yard and the chickens. Choose [Over the pot](http://127.0.0.1:8795/life/?activity=over-the-pot)
  for the cook's view of the spoon, bubbles and steam. Each angle uses
  the same people, food and clock. Motion starts paused with reduced motion.
- Try [Hounds](http://127.0.0.1:8795/life/?activity=hounds) for twelve
  individual dogs. See the alert ear and raised paw at Dolforwyn,
  the dog by the packhorse at Dolwyddelan or the hound on the ridge at
  Castell y Bere. The selected activity is kept in the local gallery URL.
- Under [Falconry](http://127.0.0.1:8795/life/?activity=falconry),
  turn on motion at Dinefwr. As the keeper lowers the glove, the bird
  turns to follow the archer crossing the terrace. At Ogmore it picks
  out the groom and at Denbigh the rider. At Laugharne watch both
  faces as the keeper inspects the [leather straps](falconry.md).
- Under **Stables**, try both sides of the aisle at Dinefwr. Switch
  between morning and afternoon to see light change along the shutters.
  Find the buckled red saddle pad and the loose blue one, then step
  out onto the terrace. The three cameras share the same clock.
  In [Stable hands](http://127.0.0.1:8795/life/?activity=stable-hands),
  watch the hay give under the horse’s lip. In the detailed view,
  broken stems spring up as it pulls away. Follow the slack in the
  lead from the rail ring to the groom’s hand.
- Try [Carters](http://127.0.0.1:8795/life/?activity=carters) for
  the workers beside seven carts. At Coity, look for the three onions.
  At Flint a small handled jug echoes the pitchers in the straw.
  At Skenfrith watch the grip move as the horse shifts its head.
- [At the door](http://127.0.0.1:8795/life/?activity=at-the-door)
  shows five visitors and their hosts together. At Kidwelly watch both
  hands go up. At Laugharne look for the cutting beside the steward’s
  apple. Keep motion on and switch to the cabin to see the reply.
- Choose [Passengers](http://127.0.0.1:8795/life/?activity=passengers)
  to sit across from a visitor. Watch the lady at Kidwelly wave, or look
  at the Chepstow letter and the packet on the seat. Choose **Carriage**
  to see the same visitor from outside.
- Choose **Packhorses** to compare the ten working animals. Inspect
  Cilgerran's fresh catch, the loaves at Dolwyddelan and the pottery
  packed in straw at Pennard. Use the side views for the worn horseshoe
  at Carreg Cennen and the tally at Swansea. Switch to
  [Pack handlers](http://127.0.0.1:8795/life/?activity=pack-handlers)
  to see the pilgrim signal at Cilgerran, the porter cradle the jug at
  Pennard or the groom stroke a horse’s cheek at Montgomery.
- Try [Exchanges](http://127.0.0.1:8795/life/?activity=exchanges) at
  Kenfig. Watch a pilgrim lift an apple to the light and return it.
  Follow the porter back to the stall or choose **Carry a load** for
  the view over the basket. Both angles share the same people and fruit.
  At Coity, compare a plait of onions with the porter's basket, then
  follow the porter across the yard to see the gardener's reply.
  At Chepstow, watch the server lift the striped linen to check the
  fruit. Follow the porter back to the stall to see the merchant's sample.
- From **Deliveries**, choose **Carry a load** to walk in the porter's
  shoes. Look down at the tray of fish at Harlech, carry vegetables at
  Coity or take a stack of linen through Ogmore. Use the motion control
  to pause and drag to leave the walk.
- From **At work**, choose **At the anvil** or **At the counter** to
  stand beside the customer. Watch the smith at Carreg Cennen, the
  baker at Denbigh, the pot seller at Kenfig or the weaver at Ogmore.
  The wider scene shows the same exchange from across the yard.
- Try [Riders at rest](http://127.0.0.1:8795/life/?activity=riders-at-rest)
  to stand with the guard at Ogmore or listen in on the conversation
  about linen at Grosmont. Turn on motion to see a rider respond with a
  nod or a glance. Choose [On patrol](http://127.0.0.1:8795/life/?activity=on-patrol)
  for the moving horses. At Flint look for the flask beside the rider’s
  leg and the glance towards the cart. At White Castle look for a loaf
  tied up for the watch. Six castles have both a meeting and a patrol.
- Choose **Portrait** to see one member of a household at conversation distance.
  **Follow a rider** tracks a mounted patrol from a stationary position.
  **From the saddle** looks over the horse's ears along the same route,
  with a level horizon. Drag to leave either tracking view. Motion uses
  the viewer's existing controls and respects reduced motion.
- **Hide new scenes** adds `life=off` to the viewer link. Use the same
  camera with the original residents still in place. With both sets of
  stills present this also switches the pictures directly on the index.
  **Lightweight** uses
  `lite=1&residents=lite`. Explicitly enable motion to animate a paused scene.
- In the guided tour, switch back to **Present day** to check that the
  additions disappear. Test keyboard, touch and reduced motion. Inspect both
  close-ups and the ordinary approach through the gate.
- Useful views include Ogmore's mounted party, Kenfig's trading street,
  Denbigh's exercise circuit, Dinefwr's two indoor stalls, Rhuddlan's
  outer ward, Chepstow's farm and Coity's yard by the barn.

## How it works

[Cast](cast.mjs) stores each activity as a colon-separated list of scene,
worker and optional guest followed by east, north and heading in metres
and degrees, with an optional raised floor. Coordinates follow the local
site model. [Errands](errands.mjs) defines straight journeys between
two positions or a walking circle around a centre. The camera sits inside
the circle. [Work](work.mjs) connects smaller incidents in the yard to each
household’s story. [Portraits](portraits.mjs) selects one of the two speakers
already in the court. [Craft](craft.mjs) gives each household one
close working view (`#daily-craft`). Its camera coordinates follow the
local X and Z axes of the selected stall or forge. The labels and
story cues are fictional.

[Duties](duties.mjs) assigns seven kinds of goods to thirty porters.
The two routes at both Kenfig and Rhuddlan have different loads.
[Carried goods](burden.js) share the hands' wrist pitch, lift and costume
draw call. The `#daily-errand` camera follows the first porter's actual
path with a small fraction of the step motion and no roll. It shares
the viewer clock and still frames the same yard when life is hidden.
The optional sixth entry on a foot route shifts the starting moment in
seconds. Use this to frame the activity ahead without changing either
endpoint, the speed or the turn. A seventh entry selects the clock for
the [Kenfig market](market-visit.md), [Coity delivery](root-visit.md)
or [Chepstow household](linen-visit.md).

[Company](company.js) places the groups and supplies the viewer's absolute
scene clock. Progressive detail uses the four existing portrait sources,
with individual fits, proportions, outfits, hair, colouring and timing.
The cast shares occupation rigs. Individual faces can resemble each other.
Only nearby residents request portraits. Compact geometry is available
immediately and remains during a failed portrait request. Existing
tracking and practice views reserve space for their subject, including
the path of a moving camera.

For a close comparison, look at the porter's coif and the server's
turned cap at Chepstow, the bare hands at Kenfig, the carter's hair
at Coity and the open palm at Raglan. The coif follows the moving
brow and gathers into two ties. The uncovered wrist rounds off inside
the hand as the elbow bends. Finger creases, short nails and the
shadows between fingers share the costume mesh. The plain disc in
the court scenes has no attributed design, date or mint. These details
are interpretations, using the existing figures and no added maps.

The [tent and stall covers](ward-cloth.js) sit over eight tents and two
market stalls at six sites. They reuse the workshop materials and keep
the original meshes and light bakes. These are decorative treatments of
existing scenery, so they stay on when hiding the new households. The
ruin comparison removes them with the other restored fittings.

Read the [people](people.md), [portraits](portraits.md), [skin tones](complexion.md),
[court dress](court-dress.md), [falconry](falconry.md), [horses](stud.md), [hoof placement](gait.md), [horse care](horse-care.md), [carriages](arrival.md), [carters and hosts](people-road.md),
[goods](road-goods.md), [draught teams](draught.md), [riding parties](riding-party.md), [saddlecloths](trappings.md), [saddle camera](saddle.md), [poultry](poultry.md), [hounds](hounds.md), [cooking](cookfire.md), [table settings](scullery.md),
[workshops](workshops.md) and [trade](trade.md) notes for anatomy, technical and artistic references,
rights and limitations. The work is AI-assisted. The models are generated
in Three.js and reuse the local Ogmore material, motion and geometry
libraries. No external game assets or Blender steps were added.

## Checks

```sh
node scripts/living/company-test.mjs
node scripts/living/people-test.mjs
node scripts/living/portrait-test.mjs
node scripts/living/complexion-test.mjs
node scripts/living/court-dress-test.mjs
node scripts/living/culling-test.mjs
node scripts/living/stud-test.mjs
node scripts/living/gait-test.mjs
node scripts/living/staff-test.mjs
node scripts/living/coat-test.mjs
node scripts/living/stud-feed-test.mjs
node scripts/living/stud-care-test.mjs
node scripts/living/handler-test.mjs
node scripts/living/yard-test.mjs
node castles/coity/threejs/tools/occupied-ground-test.mjs
node scripts/living/wagon-seat-test.mjs
node scripts/living/passenger-test.mjs
node scripts/living/people-road-test.mjs
node scripts/living/road-goods-test.mjs
node scripts/living/draught-test.mjs
node scripts/living/travelling-test.mjs
node scripts/living/falcon-test.mjs
node scripts/living/ward-cloth-test.mjs
node scripts/living/poultry-test.mjs
node scripts/living/hound-test.mjs
node scripts/living/cook-test.mjs
node scripts/living/cookfire-test.mjs
node scripts/living/kitchen-site-test.mjs
node scripts/living/coif-test.mjs
node scripts/living/hair-test.mjs
node scripts/living/workhand-test.mjs
node scripts/living/scullery-test.mjs
node scripts/living/shoulder-test.mjs
node scripts/living/fish-test.mjs
node scripts/living/rider-test.mjs
node scripts/living/ridden-tack-test.mjs
node scripts/living/trappings-test.mjs
node scripts/living/saddle-test.mjs
node scripts/living/delivery-test.mjs
node scripts/living/market-clock-test.mjs
node scripts/living/fruit-test.mjs
node scripts/living/market-pose-test.mjs
node scripts/living/market-reach-test.mjs
node scripts/living/root-clock-test.mjs
node scripts/living/root-step-test.mjs
node scripts/living/roots-test.mjs
node scripts/living/linen-clock-test.mjs
node scripts/living/linen-test.mjs
node scripts/living/linen-pose-test.mjs
node scripts/living/linen-stall-test.mjs
node scripts/living/headwear-test.mjs
node scripts/living/trade-test.mjs
node scripts/living/artisan-test.mjs
node scripts/living/bench-test.mjs
node scripts/living/cooper-test.mjs
node scripts/living/cuttings-test.mjs
node scripts/living/clearance-test.mjs
node scripts/wards/resident-sightlines-test.mjs
node scripts/living/browser-test.mjs
node scripts/living/browser-test.mjs --phone
```

Run the browser checks after generating the local index. They use Edge by
default. Set `BROWSER_CHANNEL` to another installed Chromium channel if
necessary. Use `--gallery` to check the index alone.

The cast check builds all 28 studies in both detail modes. The clearance
sweep uses body and prop bounds and terrain samples from the 25 shared
studies. The kitchen site check additionally tests the two hearth views
and kitchen footprint against the architecture at Coity and Newcastle.
It checks views of the carter and the rider across Coity’s eastern enclosure as well.
These checks cannot prove freedom from contact at every point of a
moving sleeve, wheel or rein. Review Ogmore, Coity and Newcastle in their
individual viewers. A real handset check and human review of dress, location,
performance, attribution and historical interpretation remain important.

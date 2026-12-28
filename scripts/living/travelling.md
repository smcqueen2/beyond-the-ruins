# A passenger’s belongings

These small objects illustrate the [imagined arrivals](arrival.md).
Their owners, materials and contents are storytelling choices. No
historical inventory or surviving object is being reconstructed.

| Wagon | Objects on the passenger bench |
| --- | --- |
| Chepstow | A blue-green chest, a purse and a tied packet with a red wax seal echoing the letter in the visitor’s hand. |
| Denbigh | A clasped account book with a tasselled marker and a leather satchel with the strap folded over the flap. |
| Kidwelly | A blue length of embroidered silk, a gathered purse and a loop of beads. |
| Laugharne | A willow basket of apples and a small book with two notched sticks. The marks have no numerical meaning. |
| Raglan | An enamelled chest and folded cloth with bright stitching and a matching brooch. |

The [model](travelling.js) is static in the passenger’s frame. It
inherits the tilt of the wagon. A marker and the fringes of the silk
hang over the edge. Embroidery follows the individual triangles of
the folds. Codex assisted with the geometry and checks. The three
material groups use the project’s [existing procedural grain and
weave](trade-workshop.js). No new media are required.

Run `node scripts/living/travelling-test.mjs` from the project root.
The checks use the five travelling parties at both detail settings.
They cover mesh indices, triangle budgets, deterministic construction,
the space reserved for the passenger, contact with the seat and
clearance past its front edge. The framing check projects the objects
into a wide camera. Check both ends of each bench in the viewer for
curtain overlap and watch the passenger’s hand during each gesture.

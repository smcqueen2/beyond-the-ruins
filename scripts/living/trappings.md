# Dress and baggage for the mounted horses

Eleven horses pause with attendants and eleven make short exercise circuits. Six castles have both. The people, trips, equipment and textile colours are speculative. A repeated check or curve does not identify a household or coat of arms. The links below give evidence for the setting. None establishes the appearance or contents of a particular saddle.

## Details to look for

| Setting and evidence | At a halt | On the circuit |
| --- | --- | --- |
| [Castell y Bere, ME023, the Dysynni ridge](../../castles/castell-y-bere/evidence/README.md#L15) | The rider listening to the archer has a wool roll tied behind the saddle. | — |
| [Chepstow, MM003, the gate and lower bailey](../../castles/chepstow/evidence/README.md#L19) | — | A red tie closes a letter wallet. The gate’s lattice inspired the crossing lines on its flap. |
| [Coity, listing 11254, C01–C08](../../castles/coity/evidence/README.md#L76) distinguishes the two wards and records the barn. Its contents are unknown. | The waiting horse carries a folded linen bundle with dark green ties. | A folded feed bag recalls the scoop hanging at the rail in the other ward. |
| [Criccieth, CN015, seaward entrance](../../castles/criccieth/evidence/README.md#L27) supports supply by sea. | Pale strands twist over a blue breast strap. | — |
| [Denbigh, town approach, Hemp pp. 91–92](../../castles/denbigh/evidence/README.md#L18) records chequerwork. | — | Wine and cream checks extend along the hem. The gate’s pattern has been adapted freely. |
| [Dinefwr, CM029, two working terraces](../../castles/dinefwr/evidence/README.md#L30) leaves the functions of the buildings uncertain. | — | The two straps and ochre binding on a red pad recall the stall equipment. |
| [Flint, FL003, the Dee and courtyard well](../../castles/flint/evidence/README.md#L24) | Small metal discs follow the blue leather across the chest. | A stoppered flask hangs against the saddlecloth in a pale sling. |
| [Grosmont, MM007, hall and chambers](../../castles/grosmont/evidence/README.md#L15) | A broad oval clasp catches the light on cream edging. | — |
| [Harlech, ME044, gatehouse and bridge](../../castles/harlech/evidence/README.md#L26) | Three bosses curve around an oxblood strap. | A grey mantle is rolled behind the seat with its spiral end visible. |
| [Kidwelly, CM002 and listing 11876, western range](../../castles/kidwelly/evidence/README.md#L38) places a possible great stable later than this scene. | — | Red and ochre scallops echo the bands at the visitors’ temporary rail. The inner curtain separates the two scenes. |
| [Llanblethian, GM094, ward and passage](../../castles/llanblethian/evidence/README.md#L17) | A leather pouch with a turned flap sits behind the rider’s leg. | A pale replacement strap and darker old one suggest a visit to the smith. |
| [Ogmore, GM184, crossing](../../castles/ogmore/evidence/README.md#L11) leaves medieval use open to interpretation. | A dark leather flask is tied to the red cloth. | — |
| [Raglan, MM005, change of entrance](../../castles/raglan/evidence/README.md#L16) distinguishes the two courts from later additions. | Small beads pick out gold scallops on the burgundy cloth. | — |
| [Rhuddlan, FL004, workshops and stores](../../castles/rhuddlan/evidence/README.md#L33) gives no specific trade for a particular building. | The messenger’s saddle has a short capped case. A blue knot hangs at the chest. | Two empty loops remain on the other rider’s saddle. |
| [Tenby, PE163 and the approach from the harbour](../../castles/tenby/evidence/README.md#L25) | — | The spare cord coils around a wooden toggle. |
| [White Castle, MM006, two crossings](../../castles/white-castle/evidence/README.md#L29) and [the kitchen oven](../../castles/white-castle/evidence/README.md#L34) | Pale tabs hang from a dark strap. | A loaf for the late watch peeps out of its linen wrapper. |

## Making the fittings

[Trappings](trappings.js) selects a design by castle and by the signed curvature from the existing exercise circuit. At rest the curvature is zero. The centre of a circuit sees the positive X flank on a positive turn and the opposite flank on a negative turn. The binding runs on both sides. [Cases and rolls](trappings-cases.js) use the local cut of the saddlecloth to keep the weight behind the calf. A [breast strap](trappings-chest.js) follows samples from the actual shoulder and the adjacent neck rings at each detail level. Its vertices share the horse’s bone weights. The metalwork follows the leather.

All geometry joins the horse’s existing skinned mesh and uses its material and fibre map. The lighter version simplifies the folds, stitching and bosses. There is no new texture file, render pass, independent clock or change to the random sequence of the animal. Movement at the ties is approximate. The cloth does not simulate independent wind or collisions.

The [horse equipment and yard references](stud.md#art-direction-and-rights) inform the scale and contrast of tack. [Morgan Library M.751 fol. 77v](https://ica.themorgan.org/manuscript/page/154/115343), a French depiction of earlier combat from about 1300–1310, offers a comparison for a mailed rider on a horse. It gives no direct evidence of a Welsh rider’s livery. Codex assisted with the designs, implementation and checks. All additions use original procedural geometry. No museum or game imagery is included.

## Review

Run `node scripts/living/trappings-test.mjs` from the project root with Node 24 after setup. It compares each mounted study with the same animal without additions. It checks that the old mesh is unchanged, both edges are dressed, the designs differ, the attachments stay within their bounds, and the moving reins clear the breast straps at sampled vertices. The additional budget per animal is 1,800 triangles at full detail and 600 in the lighter version. Also see the [horse tests](stud.md#model-and-checks) and [saddle camera checks](saddle.md#verification).

Inspect the standing horse at Ogmore, the rear roll at Castell y Bere, the cloak at Harlech, the grey horse at Kidwelly and the cord at Tenby. Check both flanks in free flight. The close conversations can crop the chest while the wider stop shows the full band. Compare moving and paused views on desktop and phone. Vertex distances do not rule out every cloth or tack intersection. Human review of the scene, controls and historical interpretation is still required.

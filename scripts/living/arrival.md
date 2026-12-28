# The visiting households

Select [Passengers](http://127.0.0.1:8795/life/?activity=passengers) in
the local gallery. The interior and the approach across the court share
one wagon, passenger and clock. Use the motion control to see the visitor
look up from the lap and out through the open sides.

| Castle | From the opposite seat | On the bench |
| --- | --- | --- |
| Chepstow | A visiting lady shows a sealed dispatch. | A casket and more folded letters |
| Denbigh | A clerk brings the borough accounts. | A bound book and a leather satchel |
| Kidwelly | A noblewoman recognises someone below the hall. | Beads, a purse and folded silk |
| Laugharne | The steward examines an apple. | A basket of fruit and tally sticks on a book |
| Raglan | A guest in figured wool waits in Pitched Stone Court. | A decorated chest and a folded mantle |

These are imagined visits. Covered passenger vehicles were unusual.
See the [vehicle notes](stud.md) for the historical comparison and the
limits of interpreting any of the five scenes. The costumes, stories,
brass fittings and contents have no claim to local provenance.

## Review references

For *Kingdom Come: Deliverance II*, compare [Filip Štorch’s character
concepts](https://filipstorch.artstation.com/projects/98oDYO) and
[Marcos G. Geymonat’s costume work](https://mggeymonat.artstation.com/projects/nJN86K).
Look at how cloth layers sit across joints, how the silhouette reads
from the yard and how a single accessory explains the person's role.
Use [Martin Knedla’s furniture](https://mknedla.artstation.com/projects/oJP1gq)
to judge the scale of woodwork, fastenings and upholstery next to a hand.
These are artistic comparisons only. All new geometry is generated locally.
The portraits and material sources retain the [existing credits](people.md).

## Construction

- [The bench](wagon-seat.mjs) sits on the existing vehicle frame. Its
  position depends on the luggage at the opposite end. Both axles sample
  the study’s own terrain. The [camera](arrival.mjs) uses the same pitch
  and roll, even before the rig is built or when the people are hidden.
- [The seated figure](people-passenger.js) has bent hose, a draped lap
  and small objects bound to the hand bones. [Motion](passenger-motion.mjs)
  uses the same elapsed seconds for focus, head turn, grip and greeting.
  The actor has a compact costume while the close portrait loads.
- [Belongings](travelling.md) reuse the market workshop’s three batches.
  They occupy the ends of the seat, outside the reach of resting hands.
  The [window light](cabin-light.js) uses the sky contribution on these
  materials and the passenger. Soft contact shadows follow the palms.
  Compact mode omits this shading.
- Open the passenger camera at both widths. Check the crown, hands and
  lap against the controls, then look at the passenger through the side
  opening from outside. The tests in the [local notes](README.md#checks)
  sample the frame, clearances, gaze, figures and belongings. These
  samples cannot certify every fold or every possible free-flight angle.

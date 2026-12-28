# Stone and timber in the court

The four masons and three carpenters illustrate possible tasks. The surviving fabric and records guide the choice of material or motif. The workers, their equipment and the positions and dates of these demonstrations are imagined. Dimensions in the code serve the animation.

## Evidence and interpretation

| Court | Evidence used | Look for |
| --- | --- | --- |
| Dolforwyn | [Listing 7550, materials and keep](../../castles/dolforwyn/evidence/README.md) records quarry pits and local siltstone faces around a wall core. | A thin, irregular slab with exposed bedding and smaller fractured stones below. |
| Llanblethian | [Listing 13146, gate towers](../../castles/llanblethian/evidence/README.md) distinguishes buff Sutton stone at openings from grey lias. The extent of work by 1314 remains uncertain. | The pale moulding, grey offcuts and ochre lines for the next cut. |
| Grosmont | [Listing 1949, the stone crown](../../castles/grosmont/evidence/README.md) describes trefoil gables on the chimney. The carving on this spare block is a trial. | Three compass points inside a recessed trefoil. The exercise leaves the date of the chimney open. |
| Dolwyddelan | [Cadw CN040, the ground-level door](../../castles/dolwyddelan/evidence/README.md) records sandstone jambs. The 1284 payment identifies no particular room. | A long bevel across the face of a proposed jamb. |
| Pennard | [Listing 11539 and the elevation drawing](../../castles/pennard/evidence/README.md) support scaffold sockets and distinguish a higher line of drains. | The fresh housing in a scaffold timber. Its form and the lashings are conjectural. |
| Skenfrith | [Cadw MM088, the western range](../../castles/skenfrith/evidence/README.md) describes evidence for timber buildings. | A peg above the crossing timbers, three spares on the left and a second brace on the low rails. |
| Criccieth | [Cadw CN015, the spring head](../../castles/criccieth/evidence/README.md) describes a spring and stairs. | The neck hollow, loops and waiting pail suggest one possible way to carry water. |

## Geometry and review

[The station](bench.js) samples local ground under four feet. The [stone](bench-masonry.js), [timber](bench-carpentry.js) and [tools](bench-tools.js) share the two opaque meshes from [the workshop](trade-workshop.js) and one [contact shadow](ground-shadows.js). The static workpiece meets the actor at [the common striking point](guilds.mjs). A stroke leaves the workpiece shape intact. The viewer supplies the actor and airborne chips separately.

Run `node scripts/living/bench-test.mjs` from the project root with Node 24. The checks cover both detail modes, repeated geometry, textured and untextured construction, sloping ground, support, bounds, the working point, and sightlines through the furniture from both cameras. Review the wide and `#daily-mallet` views at desktop and phone sizes. Watch the fingers, the meeting of tool and surface and the changing shadows, including on pause. The geometry tests exclude the moving figure and the surrounding castle.

Codex assisted with procedural modelling, testing and review. The stations reuse existing timber maps and local code. No new third-party assets or dependencies are required. Existing [media credits](../../docs/rights.md) still apply. Human review of the reconstruction and its interpretation is needed.

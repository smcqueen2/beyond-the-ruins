# Window review for the 22 castle studies

The reconstruction adds 229 panels across 17 studies. A panel can fill just the arch over an existing frame, the section above a crossbar, or a whole opening behind several stone divisions. It is a modelling unit. The total cannot tell us how many medieval windows contained glass.

At [Old Soar Manor, Kent](https://www.english-heritage.org.uk/visit/places/old-soar-manor/history/), English Heritage describes shutters and glazing together in the late thirteenth-century solar and a fully glazed chapel window. This supports trying glass in selected rooms of high status. For later houses, [Cadw’s historical introduction to windows and doors](https://cadw.gov.wales/windows-and-doors) describes the spread of leaded glazing in mullioned windows in the sixteenth century. [SPAB’s account of leaded lights](https://www.spab.org.uk/advice/leaded-lights) explains how small panes were assembled. The pale tint, size of the diamonds, leading, ripples and which portions of the windows were filled are speculative. The comparisons do not establish a local design.

The linked site notes identify the sources for the rooms and openings. Each changed site also has a **Pale leaded glass** note in its historical confidence section. The original glass, shutters, wall openings and doorways remain in place. No new sheet is visible in the present day.

| Study and evidence | Panels | Choice in the earlier view |
| --- | ---: | --- |
| [Abergavenny](../../../sites/abergavenny/README.md) · MM056, gatehouse and western rooms | 16 | Six lights in the heated gate chamber, four in the proposed hall and six in the solar tower. Keep the damaged cellar clear. |
| [Aberystwyth](../../../sites/aberystwyth/README.md) · Cadw 10313, great hall footings | 4 | Two windows on each side of the proposed royal hall. The location and elevation of this room are uncertain. The third courtyard opening is the door. |
| [Beaumaris](../../../sites/beaumaris/README.md) · Cadw 5574, north gatehouse | 4 | Above the crossbars of four hall windows. The western bay is a doorway. Retain the two existing interpretations of the chapel glass. |
| [Caernarfon](../../../sites/caernarfon/README.md) · Cadw 3814, gate towers and hall | 10 | Upper sections of the four pierced tower windows and six proposed hall windows. Keep the passages, loops and dark inset details distinct. Completion of the hall is speculative. |
| [Caerphilly](../../../sites/caerphilly/README.md) · Cadw 13539, hall | 4 | Both pairs flanking the fireplace. The door at the end remains open. |
| [Carew](../../../sites/carew/README.md) · Cadw 5937 and Cobb pp. 35–36, 39–40 | 12 | Five windows in the Great Hall, the centre of its projecting bay and six in the eastern rooms. The Long Gallery deliberately retains its unfinished glazing, as described at the last stop. |
| [Conwy](../../../sites/conwy/README.md) · Cadw 3250, surviving window dressings | 44 | Close the empty heads above the existing reconstructed wooden frames. All lower glass remains intact. |
| [Dinas Brân](../../../sites/dinas-bran/README.md) · DE021 and CPAT 1739 §§4.7–4.13 | 19 | Complete 17 existing window heads. Try pale glass above the shutters in the two tall south openings. The use of the room is disputed. |
| [Dolbadarn](../../../sites/dolbadarn/README.md) · Ryder p. 179 | 0 | Keep the seated windows with folded shutters. The surviving seats offer little basis for deciding whether to fit glass here around 1260. |
| [Dryslwyn](../../../sites/dryslwyn/README.md) · Caple, excavation summary and §1.3, Cadw 10934 | 6 | The site has evidence of glazing. Try the three chapel lancets and the three openings beside the hall door. Leave shutters in the apartments. |
| [Ewloe](../../../sites/ewloe/README.md) · Hemp pp. 14–17 | 0 | Preserve the shuttered Welsh Tower recesses and the blocked northern feature. Evidence for glazing these around 1270 is weak. |
| [Holt](../../../sites/holt/README.md) · Palmer pp. 398–399, Norden’s description of the ranges | 21 | Both faces of the upper ranges, including the hall over the stables. Complete the arch above the existing chapel glass. Leave the lower openings and river entrance alone. |
| [Llandovery](../../../sites/llandovery/README.md) · Royal Commission 1917, no. 276 | 0 | The summit room is conjectural. Retain the small working light, gate and later grilles. |
| [Llansteffan](../../../sites/llansteffan/README.md) · Cadw 9405, Great Gatehouse | 4 | Above the crossbars in the paired court windows of the two upper rooms. Leave the vault holes and flanking slits clear. |
| [Llawhaden](../../../sites/llawhaden/README.md) · Cadw 6065 and PE024, hall, apartments and chapel | 24 | Three gatehouse windows, ten in the hall and solar, six in the guest rooms and five in the chapel. Leave prison, basement and service openings clear. |
| [Loughor](../../../sites/loughor/README.md) · Royal Commission first-floor west window detail | 0 | The west opening has a grille and room for a shutter. Keep that interpretation. |
| [Newcastle Emlyn](../../../sites/newcastle-emlyn/README.md) · Evans p. 145, Appendix A | 18 | Try leaded panes in divided upper windows of the house and gateway. The ten glass windows recorded over the stable already have panes. |
| [Newport](../../../sites/newport/README.md) · Knight pp. 31–36 | 15 | Select the mullioned windows of the hall, chambers and tower ranges. Preserve the landing, gallery slits, doorways and later tower enlargement. |
| [Oystermouth](../../../sites/oystermouth/README.md) · Cadw 11518 and the community excavation | 10 | A pale treatment for the heated gate room, hall and north range. The five coloured chapel windows retain their separate interpretation. The modern walkway stays as it was. |
| [Pembroke](../../../sites/pembroke/README.md) · Cadw 6314, hall descriptions | 13 | Upper sections above the timbers of nine hall windows and the heads of four glazed keep windows. Keep the lower hall sections clear for shutters. |
| [Tretower](../../../sites/tretower/README.md) · Radford pp. 25–30 | 0 | The earlier hall windows have been blocked by this date. Preserve the tower recesses, stair access and disputed high doorway. |
| [Weobley](../../../sites/weobley/README.md) · Cadw 11534, hall and solar | 5 | Two divided windows in each room and the head above the existing glass in the east window. The barred kitchen openings stay clear. |

## Verification

The site generators in [scripts/reconstructions](../../../scripts/reconstructions/README.md) place each panel in the same coordinates as its opening. Regenerate with Node 24 and repeat with `--check`. [The viewer](../../../scripts/heritage/chapel-glass.js) uses the existing chapel shader with a separate pale palette and transparency. Panels share one additional draw per model. The desktop treatment uses the existing sky map. The compact and lightweight versions keep the leading and omit that lookup.

Run `node scripts/heritage/environment-test.mjs` to check all panel counts, both eras, rays at the sills and heads and outside the openings, and the separate Oystermouth chapel tests. Compare Dryslwyn at `three-lights`, Llawhaden at `lights`, Newport at `hall` and Carew at `glass-in-waiting` with the same camera and lighting in both eras. The rays test the glass mesh. A person should check the join to the stonework and the visibility of views through the glass.

Codex assisted with source comparison, modelling, code and checks. No new third-party media were added. The historical choices and rendered results need human review.

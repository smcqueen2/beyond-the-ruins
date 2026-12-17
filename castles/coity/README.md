# Coity Castle · modelling brief

[Open the photorealism viewer](threejs/Coity.html) · [Comparison gallery](threejs/Review.html#release-review) · [Viewer controls and build](threejs/README.md)

Castell Coety occupies slightly raised ground in Coity Higher, Bridgend. Cadw's scheduled record GM004 gives British National Grid **E 292323, N 181500**. Use that point to find the site and terrain tile. [Cadw scheduled monument record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2853&lang=en)

## Reconstruction around 1500

Use **around 1500** as an editorial target for the late medieval castle after the fifteenth-century Gamage repairs. The two wards, keep and southern domestic range give the scene its identity. The west approach leads through the outer ward and middle gate. A separate north-east entrance faces the church, and the outer ward also had a south gate. Cadw dates domestic changes to the later fifteenth or sixteenth century, so keep the additional storey, inserted Tudor windows and associated chimney work on a separate layer until the individual features can be phased. [Cadw listed building record](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254) · [Heneb historic environment record](https://archwilio.org.uk/her/chi3/report/page.php?watprn=GGAT00370m)

The **2026-12-17** second pass refines the keep, its vaults, the four gatehouses and the south range using published Royal Commission plans and sections. **Play west approach** now follows the passage north of the middle gate guardroom. **Highlight inferred details** shows the roof, masonry and bridge completions in ochre. The terrace and approach levels follow modern LiDAR. [Measurements and modelling decisions](evidence/README.md#second-3d-pass--2026-12-17)

The third pass details the sandstone façades, gate fittings, vault ribs and slate roofs. Compare the north-east gate in **Raking sun** and **Diffuse light** to inspect the stone relief. Timber fittings and roof finishes remain interpretive. [Third-pass evidence](evidence/README.md#third-3d-pass--2026-12-17)

Passes 8–10 finish the landscape, daylight and interactive release. Modern LiDAR supplies the ditch and banks. Paving extent, paths, planting and optional supplies are illustrative. [Landscape and lighting evidence](evidence/pass-8-10-landscape-and-light.md)

| File | Use |
| --- | --- |
| [Evidence and sources](evidence/README.md) | Phases, feature confidence, provisional dimensions, terrain downloads and survey gaps |
| [Site relationships](evidence/site-relationships.svg) | Orient the wards, keep, entrances, domestic buildings and ditch |
| [Keep volume](evidence/keep-volume.svg) | Compare historical footprint measurements and identify the vaulting and roof decisions |

The [working layout](threejs/src/Layout.json) is in metres and the model groups carry the evidence register’s feature IDs. Missing roof and wall heights remain provisional, and the reproduced survey figures still need checking against the original sheets and surveyed registration controls.

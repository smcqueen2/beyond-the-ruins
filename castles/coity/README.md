# Coity Castle · modelling brief

[Open the first reconstruction pass](threejs/Coity.html) · [Viewer controls and build](threejs/README.md)

Castell Coety occupies slightly raised ground in Coity Higher, Bridgend. Cadw's scheduled record GM004 gives British National Grid **E 292323, N 181500**. Use that point to find the site and terrain tile. [Cadw scheduled monument record](https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2853&lang=en)

## First reconstruction

Use **around 1500** as an editorial target for the late medieval castle after the fifteenth-century Gamage repairs. The two wards, keep and southern domestic range give the scene its identity. The west approach leads through the outer ward and middle gate. A separate north-east entrance faces the church, and the outer ward also had a south gate. Cadw dates domestic changes to the later fifteenth or sixteenth century, so keep the additional storey, inserted Tudor windows and associated chimney work on a separate layer until the individual features can be phased. [Cadw listed building record](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254) · [Heneb historic environment record](https://archwilio.org.uk/her/chi3/report/page.php?watprn=GGAT00370m)

The **2026-12-17** exterior pass starts with a provisional alignment of Cadw’s plan to Welsh Government LiDAR. **Play west approach** enters the outer ward, frames the middle gate beside the keep and finishes in the inner ward. The route follows modern ground levels through the model’s gate openings. Medieval approach levels and thresholds still need survey evidence.

| File | Use |
| --- | --- |
| [Evidence and sources](evidence/README.md) | Phases, feature confidence, provisional dimensions, terrain downloads and survey gaps |
| [Site relationships](evidence/site-relationships.svg) | Orient the wards, keep, entrances, domestic buildings and ditch |
| [Keep volume](evidence/keep-volume.svg) | Compare historical footprint measurements and identify the vaulting and roof decisions |

The [working layout](threejs/src/Layout.json) is in metres and the model groups carry the evidence register’s feature IDs. Check the alignment against the RCAHMW measured plan and obtain measured heights before developing the architectural detail.

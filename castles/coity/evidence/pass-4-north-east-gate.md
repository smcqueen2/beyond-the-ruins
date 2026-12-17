# Coity Castle · Pass 4 survey check and gate references

**2026-12-17** · Published third-pass layout, c.1500 reconstruction. Dimensions are in metres. Horizontal coordinates are east and north from British National Grid E 292300, N 181500. Levels use the source LiDAR heights. The viewer subtracts 65 m.

## Registration

The Royal Commission plates supply local dimensions for individual buildings. The Cadw ground plan supplies the site-wide position against modern Welsh Government LiDAR tile **SS9281**, acquired **2022-01-13**. The north-east gate was a control in the original four-point fit. Its apparent agreement is therefore expected. The alignment uses approximately 8.92 image pixels per metre on the 1100 × 771 Cadw image. [Cadw ground plan](https://www.peoplescollection.wales/items/575074) · [Royal Commission site record](https://coflein.gov.uk/en/sites/94504) · [LiDAR tile catalogue](https://datamap.gov.wales/layers/geonode:welsh_government_lidar_tile_catalogue_2020_2023)

| Fit control | Cadw image pixel from upper left | Original LiDAR pick, E / N | Fitted E / N | Residual |
| --- | --- | --- | --- | --- |
| Outer north-west turn | 79, 220 | −38.50 / 24.20 | −37.85 / 23.36 | 1.06 m |
| Outer south-west junction | 156, 498 | −36.50 / −10.00 | −37.65 / −8.99 | 1.53 m |
| North-east gate | 979, 172 | 60.50 / 1.50 | 61.00 / 2.22 | 0.88 m |
| Outer north tower | 504, 89 | 12.00 / 26.00 | 12.00 / 25.11 | 0.89 m |

The residual RMS is **1.12 m** across the four approximate controls. For Cadw pixel `(x, y)`, the fitted local easting is `0.10827531x − 0.02927171y − 39.96499643`. Local northing is `−0.02927171x − 0.10827531y + 49.49757996`. These numbers reproduce the fit; the source resolution and point selection limit its accuracy.

### Checks away from the four controls

The profiles use the original co-registered 1 m DTM and DSM. At each working wall centre, take the cell centres within 0.6 m along the wall and 4 m on either side. Compare contiguous bands of positive DSM minus DTM in these strips. The surface includes standing fabric and vegetation. Offsets describe the raster, with an effective resolution of about a metre. [DTM](https://dmwproductionblob.blob.core.windows.net/lidar-zips/2020-22/dtm/wg_del_21_292181_20220113dtm.tif) · [DSM](https://dmwproductionblob.blob.core.windows.net/lidar-zips/2020-22/dsm/wg_del_21_292181_20220113dsm.tif) · [Third-pass working geometry](../threejs/src/Layout.json)

| Surviving feature | Model check points, E / N | Comparison and confidence |
| --- | --- | --- |
| Curtain south-east of the church gate | 63.42 / −8.92 and 63.63 / −10.58 | Both profiles peak at E 61.5, at grid N −9.5 and −10.5, with about 6 m of relief. This is about **2 m towards the ward** from the model line. The standing wall is visible as a continuous band here. Moderate confidence in the discrepancy, low confidence in how much belongs to the centreline, wall lean, batter or raster. |
| Inner north curtain towards the keep | 45.98 / 8.45 and 50.25 / 7.08 | About **3 m of relief at the working line** in both strips, with a broader and taller return several metres towards the ward. The visible band reaches the line, but the raster alone cannot distinguish the wall crest from vegetation or other returns. Low confidence in a centreline correction. |
| Keep north-west wall | 22.74 / 7.52 and 24.00 / 9.07 | Strong returns near E 23.5 are within **0.7 m** of the working wall centre in these profiles. This supports the position of this length of the keep at raster scale. It gives limited control over the adjoining middle gate. |
| Keep and middle-gate junction | 23.42 / 1.55, across the keep’s south-west wall | Several returns of different heights overlap the expected wall and passage. The Royal Commission plan provides the better local control for the keep envelope and the passage north of the guardroom. The junction and lost gate upper storey remain low confidence in elevation. [Keep and middle-gate plan](https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-plan-04.jpg) |

### Approaches and thresholds

For each gate, sample the modern DTM at its working centre and at the inner and outer face positions along the model passage axis. Values below come from the covering raster cell and are rounded to 0.1 m. The working floor values use the viewer’s packed ground interpolation at the gate centre minus 0.10 m, as in `gateMasonry`. The table records the model’s vertical placement and present-day surface together. The plate’s measured vertical proportions and modern LiDAR have no verified shared threshold datum. [Gate geometry source](../threejs/src/surveyed-buildings.js) · [Published north-east gate section](https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-plan-22.jpg)

| Gate | Modern ground, inner face / centre / outer face | Model floor datum | Interpretation |
| --- | --- | --- | --- |
| West | 68.1 / 68.0 / 68.0 m | 67.9 m | Modern route is nearly level locally. The medieval paving height remains open. |
| Middle | 67.9 / 68.0 / 67.8 m | 67.9 m | The present grade supports a continuous walk. The surviving junction and infilled approach need a levelled survey for the period threshold. |
| North-east | 68.1 / 68.0 / 64.2 m | 67.3 m | The ditch falls sharply beyond the entrance. The timber deck is at about 67.4 m and the modern DTM at its outer end is about 68.1 m. Its approach tie-in needs review. Masonry crossing the cells and the 1 m grid limit what can be read as a sill. |
| South | 67.1 / 66.7 / 66.6 m | 66.6 m | Relative fall is visible across the gate. The exact south bridge and passage levels remain provisional. |

## North-east gate reference sheet

| Reference and viewpoint | Scale anchors and later modelling use | Use in the project |
| --- | --- | --- |
| Royal Commission gate plate, 1991 inventory. Ground floor **a**, church elevation **d**, transverse and ward-facing sections **e–f**, enlarged arch detail **i** | The main 10 m bar spans about 265 px in the 968 × 1200 reproduction. Keep the working **6.15 × 7.15 m** tower, **1.82 m** entrance span and **10.4 m** height to the surviving corbel zone. Read opening splays, rebates and moulding depths from the relevant plan or detail scale; the enlarged arch uses its own 2 m bar. The plate distinguishes later repairs and dashed reconstruction from surviving work. | Linked reference. Image rights need clearance before redistribution. [Gate plate](https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-plan-22.jpg) |
| J. Stringer exterior photograph, looking from the churchyard approach towards the outer façade | Locate the cut dressings and their returns, two-centred head, paired light and corbel line. Use the plate’s entrance span to relate features in the same wall plane. Grey-brown rubble, redder beds and pale mortar inform the palette. | Linked reference for appearance. Reuse needs rights confirmation from the photographer or rights holder. [Church-facing photograph](https://medievalheritage.eu/wp-content/uploads/2018/04/Coity-41.jpg) |
| J. Stringer ward-side photograph, looking outward at the gate from inside the ward | Compare the inner doorway, asymmetry and depth of the passage and the rubble-to-dressings transition. Use the measured plate for dimensions; the photograph provides relative positions and material cues. | Linked reference. Reuse needs rights confirmation from the photographer or rights holder. [Ward-facing photograph](https://medievalheritage.eu/wp-content/uploads/2018/04/Coity-30.jpg) |
| Royal Commission keep ground floor and sections | The ground-floor scale bar spans about 550 px per 15 m in the 1200 × 700 reproduction. Retain the working **12.35 × 10.5 m** keep above the batter and approximately **9.7 m** middle-gate passage. The sections constrain relative vault crowns and the changes in floor level inside the keep. | Linked references. Image rights need clearance before redistribution. [Plan](https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-plan-04.jpg) · [Sections](https://medievalheritage.eu/wp-content/uploads/2022/02/Coity-plan-06.jpg) |
| Cadw listing, Cadw site plan and Welsh Government LiDAR | Cadw identifies rubble sandstone, ashlar dressings and surviving upper features. The site plan and LiDAR supply the working grid and modern bank and ditch profiles. | Cadw drawing linked under its Creative Archive Licence. Welsh Government LiDAR via DataMapWales, contains public sector information licensed under the Open Government Licence v3.0. [Cadw listing](https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11254) · [Cadw plan](https://www.peoplescollection.wales/items/575074) · [OGL v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) |

### Decisions for Pass 5

- Keep the north-east gate axis, tower footprint and portal span as working controls. Use the scale differences within the plate to refine the deep reveals, arch stones, corners and corbels.
- Hold the initial curtain return at its junction with the tower. Carry the roughly 2 m discrepancy south-east of the gate into wider curtain work. A measured masonry face and its reference level are needed before realignment.
- Use the current sill and deck as temporary geometry while refining the joint. The outer landing, historic deck pitch, lost parapet, upper masonry and complete timber fittings retain their inferred classification.
- Seek the original gate sheets and section levels, especially the threshold, ditch bank and curtain tie-in. Coflein lists the Royal Commission’s **Coity MR1** field notebook, accession **6347175**, dated 1985. The catalogue identifies a lead for the original survey. The surviving sheets, datum and reproduction rights remain to be confirmed. [MR1 field notebook](https://coflein.gov.uk/en/archives/6347175) · [Site archive catalogue](https://coflein.gov.uk/en/sites/94504/archives)

[Pass 4 review gallery](../threejs/Review.html) · [Main evidence register](README.md) · [Photorealism plan](../threejs/Photorealism-plan.md)

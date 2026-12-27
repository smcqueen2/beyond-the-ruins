# Relief on the Wales map

The shading shows present-day hills under simulated light from the north-west. It gives a sense of the valleys, ridges and mountain ranges around the ruins. The shading fades towards the coast and the edges of the survey area. Use the map for exploration only.

## Terrain credits

[Mapzen Terrain Tiles on AWS Open Data](https://registry.opendata.aws/terrain-tiles/) was accessed on 27 December 2026. The [source headers](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md#source-headers) for the 42 tiles identify three datasets.

- SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey.
- Global ETOPO1 data from the National Centers for Environmental Information, NESDIS, NOAA, U.S. Department of Commerce. The sea floor is excluded from the shading.

Beyond the Ruins derived the shading from elevation values, adjusted the contrast and colours, and reduced the resolution for this map. [Terrain tile credits and terms](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

## Rebuild the overlay

The WebP is already included with the site. To recreate it from the public elevation data, install the Ogmore build dependencies, then run the generator from the repository root.

```sh
npm ci --prefix castles/ogmore/threejs --ignore-scripts --no-audit --no-fund
node scripts/map/relief.mjs
```

The generator joins Web Mercator zoom 8 tiles at x 122–128 and y 81–86 before sampling slopes across their boundaries. The resulting `assets/map/relief.webp` covers the Leaflet bounds `[[49.83798245308484, -8.4375], [54.977613670696265, 1.40625]]`. The image is an optional regional layer. Castle coordinates and the underlying map work independently of this extent.

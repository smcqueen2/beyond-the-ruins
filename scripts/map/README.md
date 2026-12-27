# Catalogue map

Both views use [the same catalogue](../../assets/ruins.js), Area filter and card builder. Add a site by following [the location guide](../../docs/ruin-locations.md). The optional overview, regional names and [relief](../../docs/map-relief.md) give Wales context. All other regions use the same global geography and clustering. Relative paths work under a project subdirectory.

## Behaviour

- The list is the default. `?view=map#explore` opens the map. The `area` query parameter accepts a catalogue area label. The switch preserves the filter and the last map position while the page stays open.
- Select a group to zoom, or select a castle pin to see its photograph. The whole card opens the ruin’s page, where you can choose a tour or guide. At maximum zoom, a group lists the sites that still overlap. Use Tab, Enter or Space on markers, Escape to dismiss a card, and the arrow and +/− keys when the map has focus. The top button fits all matching sites.
- [Cadw’s place finder](https://cadw.gov.wales/visit/places-to-visit/find-a-place-to-visit/map) informed the shared filters and previews. [Scottish Government map guidance](https://designsystem.gov.scot/guidance/maps/building-accessible-maps) informed keyboard navigation and keeping the equivalent list available.
- [Leaflet](https://leafletjs.com/) handles interaction. [Supercluster](https://github.com/mapbox/supercluster) indexes the filtered catalogue, with longitude first in GeoJSON. The map uses Web Mercator, which covers latitudes up to about 85° north and south.
- [Geography](../../assets/map/geography.js) draws selected Shortbread layers from [VersaTiles](https://docs.versatiles.org/guides/use_tiles_versatiles_org) on canvas. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The list makes no tile requests. The public tile server has no uptime guarantee. During an outage the pins and list still work. To self-host, point `provider` at an equivalent Shortbread endpoint and update credits in the homepage.

## Maintenance

The deployed site uses static files. Rebuild the vendor JS, CSS and licence file only when changing dependencies. From the repository root with Node 24, run

```sh
npm ci --prefix scripts/map --ignore-scripts
npm run build --prefix scripts/map
node scripts/check-catalogue.mjs
```

To test, install the [Ogmore build dependencies](../../README.md#publishing-the-site) for Playwright, serve the repository on port 8783 and run `node scripts/map/test.mjs`. Set `SITE_URL` to test another HTTP server or the published site. The default browser is Edge. Set `CHANNEL=chrome` for Chrome. Browser tests use live tiles for the normal path and intercept only in the test browser for the sample world catalogue and outage checks.

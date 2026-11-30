# Circuit data, attribution and accuracy

Prepared 2026-11-30 for APEX Motorworks. This is an unofficial game; no circuit operator endorsement is implied.

## Scale and precision

| Circuit | Published lap length | Geographic vertices | Modelled nominal road width |
| --- | ---: | ---: | ---: |
| Yas Marina, post-2021 GP layout | 5,281 m | 132 | 14 m |
| Monza GP | 5,793 m | 124 | 12 m |
| Nürburgring Nordschleife, full lap | 20,832 m | 1,067 | 10 m |

The route follows geographic coordinates projected to local metres, then receives a small uniform horizontal scale adjustment to match the published **3D centreline length**. The runtime uses a centripetal Catmull–Rom curve and samples it at approximately 3 m spacing. This sampling interval is NOT a claim of 3 m measurement accuracy. Original sparse segments are interpolated. The processed points are available in [track-data.json](./track-data.json).

Terrain elevation comes from the **Copernicus DEM 2021 GLO-90** via Open-Meteo, a 90 m resolution elevation model. Samples are taken approximately every 35 m, filtered over seven samples and interpolated. Heights are relative to each route's first point. Terrain elevation may include vegetation, buildings and other features; it is not a surveyed racing surface.

This is **not laser-scanned or survey-grade**. Variable road width, banking, kerb heights, surface bumps, barriers, buildings, vegetation and precise start/finish-line placement have not been measured. Scenery and those details are procedural approximations. Nordschleife's start is snapped near T13; the two GP tracks retain their source start coordinates. There is no centimetre-level error bound. APEX Test Circuit, the skidpad and endless highway are fictional.

## Horizontal source data

### Yas Marina and Monza

Tomislav Bacinger, [f1-circuits](https://github.com/bacinger/f1-circuits): `circuits/ae-2009.geojson` and `circuits/it-1922.geojson`. The Yas file contains the newer layout despite its historical first-race filename. Licensed under MIT; the full copyright and permission notice is retained in [bacinger-MIT.txt](./licenses/bacinger-MIT.txt). Original files are retained in `src/data/yas.json` and `src/data/monza.json`.

### Nordschleife

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Relation 38566](https://www.openstreetmap.org/relation/38566), Overpass snapshot timestamp 2026-07-02T16:51:45Z. The raw response was obtained from the published cache in [pfyhr/kerbhopping](https://github.com/pfyhr/kerbhopping) and is retained as `src/data/nordschleife-osm.json`.

The original OSM data and the derived Nordschleife coordinate database are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The Nordschleife record in `track-data.json` is the public downloadable derivative database. Projection, height interpolation, start-point rotation and length correction are the modifications. This share-alike database license does not replace the licenses of the separately identified GP datasets or the game software. The upstream repository's MIT notice is also retained in [kerbhopping-MIT.txt](./licenses/kerbhopping-MIT.txt); it does not replace OSM's database license.

## Elevation source

Elevation data: [Open-Meteo](https://open-meteo.com/en/docs/elevation-api) / Copernicus DEM 2021 release GLO-90. ESA data DOI: [10.5270/ESA-c5d3d65](https://doi.org/10.5270/ESA-c5d3d65). API data are supplied under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Processing changes: seven-sample weighted smoothing, interpolation and conversion to local relative height. The original elevation responses and coordinate arrays are retained as `src/data/*-elevation.json`. No API calls or API key are needed during gameplay.

## Official length references

- [FIA, 2025 Abu Dhabi Grand Prix circuit map](https://www.fia.com/system/files/decision-document/2025_abu_dhabi_grand_prix_-_event_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_quarantine_zone_and_red_zones.pdf): 5.281 km.
- [Autodromo Nazionale Monza, circuit](https://www.monzanet.it/en/circuit/): 5,793 m; official width range 10–12 m (the game currently uses a fixed 12 m).
- [Nürburgring, Record Drives](https://nuerburgring.de/info/nuerburgring/records?locale=en): full 20.832 km lap, start/finish near grandstand T13.

## Reproduction

Run `python scripts/build-track-data.py` from the repository. Existing elevation caches are reused; only missing caches require Open-Meteo network access. This regenerates both `src/data/circuits.json` and `public/track-data.json`. Runtime geometry generation is in `src/tracks.js`. Tests check finite geometry, surface normals, lap closure and distance agreement within one metre; these checks validate software consistency, not real-world surveying accuracy.

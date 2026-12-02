# NDVI and Image Explorer

A Google Earth Engine app for browsing Landsat 8 imagery and vegetation health (NDVI) for any county-level administrative area in the world, for any year from 2013 to 2023.

**[Open the live app](https://ee-pmaffei.projects.earthengine.app/view/imagery-and-ndvi-explorer-by-peter-maffei)**

Built by Peter Maffei for GEOG 182C, Advanced Remote Sensing (Dr. Bo Zhou), UCLA.

![App screenshot](screenshot.jpg)

## What it does

1. Pick a **country**, then a **state/province**, then a **county/district**. Each list fills in from the one before it.
2. Pick a **year** with the date slider.
3. The map zooms to the selected area and shows:
   - a **true-color composite** (bands 4-3-2) built from every clear Landsat 8 scene that year
   - an **NDVI layer** (off by default; toggle it in the Layers menu), with a legend
   - the **boundary** of the selected area

## How it works

| Step | What happens | Code |
|---|---|---|
| Boundaries | Three administrative levels (country, state, county) drive the cascading dropdowns. Lists are sorted alphabetically, with the United States moved to the top. | `gbl0`, `gbl1`, `gbl2`, `ui.Select` |
| Filtering | Landsat 8 scenes are filtered to the selected area and year. | `filterBounds`, `filterDate` |
| Cloud masking | Bit 6 of the `QA_PIXEL` band flags clear pixels, and everything else is masked out. | `clrMsk()` |
| Scaling | Collection 2 digital numbers are converted to surface reflectance (× 0.0000275, − 0.2). | `dnToSr()` |
| NDVI | `(NIR − Red) / (NIR + Red)` using `SR_B5` and `SR_B4`. | `NDVI()` |
| Compositing | A per-pixel **median** across the year's clear scenes removes leftover clouds and shadows, then the result is clipped to the area. | `.median()`, `.clip()` |
| Display | Layers and the legend are rebuilt each time the selection changes. | `mapMaking()`, `createNDVILegend()` |

## Reading the NDVI layer

NDVI is shown across its full range, −1 to 1, on a diverging blue–white–green scale centered on zero:

| NDVI | Color | Typical surface |
|---|---|---|
| Below 0 | Blue | Water, snow, ice, cloud |
| About 0 to 0.1 | White | Bare soil, rock, sand, pavement |
| About 0.2 to 0.5 | Light green | Grassland, shrubs, young crops |
| About 0.6 and up | Green | Dense, healthy vegetation |

## Data

| Dataset | Earth Engine ID | Used for |
|---|---|---|
| Landsat 8 Collection 2, Level 2 surface reflectance | `LANDSAT/LC08/C02/T1_L2` | Imagery and NDVI |
| FAO GAUL administrative boundaries, levels 0–2 | `FAO/GAUL/2015/level0`, `level1`, `level2` | Country, state and county selection |

## Running the code yourself

The script expects four imports, which the original project defines in the Code Editor's imports panel. To run it standalone, paste this at the top of `ndvi-explorer.js`:

```js
var gbl0 = ee.FeatureCollection('FAO/GAUL/2015/level0');
var gbl1 = ee.FeatureCollection('FAO/GAUL/2015/level1');
var gbl2 = ee.FeatureCollection('FAO/GAUL/2015/level2');
var ls8Sr = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2');
```

Then open [code.earthengine.google.com](https://code.earthengine.google.com), paste the script, and click **Run**. You need an Earth Engine account and a Cloud project.

## Possible improvements

- **Year selection:** the date slider steps in 365-day periods, so leap years shift the window slightly. A simple year dropdown would be clearer.
- **Statistics:** adding a chart of mean NDVI over time for the selected area (`ui.Chart.image.series`) would turn the viewer into an analysis tool.
- **Sensors:** merging Landsat 9 (2021 onward) would add more clear scenes per year.

## Changelog

- **December 2026:** NDVI layer stretched to the full −1 to 1 range so the colors match the legend (water now shows in blue, bare ground near white).
- **2024:** Original version, built for GEOG 182C at UCLA.

## Tools

JavaScript · Google Earth Engine API · Earth Engine UI API · Landsat 8 · FAO GAUL

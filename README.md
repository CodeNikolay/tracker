# My Tracker

Dark productivity app with a dashboard, nutrition tracker, training log, habits and a study timer.

## Getting started

The app needs no installation and no build step. Start a small web server in the project folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Structure

- `index.html`: the whole app (HTML, CSS and JavaScript)
- `landscapes/`: 24 mountain pictures for the study timer, each with a preview image (`-small`)

The fonts Inter and Source Serif 4 are loaded from Google Fonts. Without an internet connection, system fonts are used.

## Pictures

There are 13 realistic scenes of different places, seasons and times of day, and 11 illustrations, each in its own style (flat vector, cut paper, woodblock print, travel poster, neon, stained glass, contour map, engraving, pixel art, voxels, low poly).

- Every picture covers 2560 × 1500 units. The inner 1920 × 1080 always stay visible, the margin fills the rest of the window, so there are no bars in full screen.
- Each entry in `LAND` in `index.html` holds the route of the dot (`pts`) in coordinates of the inner area.

Most of the mountains are computed from real elevation data: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS (Mapzen, with data from SRTM, USGS 3DEP, EU-DEM, LINZ and [others](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). The rock detail, plants, water, light and sky are artistic, so the pictures are not photographs.

## Storage

- **As an artifact on claude.ai:** in the artifact's database.
- **Everywhere else:** in the browser's `localStorage`, so only in that browser and at that address.

The two are not synchronised.

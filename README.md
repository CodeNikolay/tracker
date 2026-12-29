# My Tracker

Dark productivity app with a dashboard, nutrition tracker, training log, habits and a study timer.

## Getting started

The app needs no installation and no build step. Open `index.html` in a browser, or start a small web server in the project folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Entries belong to the address they were made at, so stay with one of the two ways.

## Structure

```
index.html            page frame, loads the styles and scripts
css/
  base.css            colours, typography, buttons, form fields
  layout.css          sidebar, page and columns
  components.css      cards, chips, meals, calendar, dropdown
  charts.css          chart cards, plots, donuts
  timer.css           study timer
js/
  utils.js            text, number and date helpers
  icons.js
  data/               foods, nutrients, exercises, pictures, sample data
  store.js            app state, reading and saving entries
  calculations.js     goals and everything derived from the entries
  components.js       building blocks shared by the views
  dropdown.js, calendar.js
  charts/             drawing.js draws, catalog.js lists all history charts
  timer/              session.js (time), route.js (position on the trail), timer.js (display)
  views/              one file per page
  render.js           draws the sidebar and the current view
  actions.js          everything the user can do
  app.js              events and start
images/               pictures of the study timer, each with a preview (`-small`)
```

The scripts are plain files without modules, because browsers block modules when a page is opened directly from the disk. They share their top-level names and load in the order given in `index.html`.

How it works: a click on an element with `data-action="name"` runs the function of that name in `actions.js`. It changes the state or an entry and calls `render()`, which draws the current view again.

To add a chart, append an entry to `CHARTS` in `js/charts/catalog.js`. To add a page, create a file in `js/views/`, load it in `index.html` and register it in `js/render.js`.

The fonts Inter and Source Serif 4 are loaded from Google Fonts. Without an internet connection, system fonts are used.

## Study timer

By default a session has three hours of study in four rounds of 45 minutes, with three breaks of 10 minutes. Study time, break and rounds can be changed in the timer.

Every picture has a hiking trail with a start, three checkpoints and a destination, for example a camp, a hut and a summit cross. The dot walks from one place to the next while you study and rests at a checkpoint during each break.

## Pictures

There are 29 pictures: 13 landscapes, 6 in pixel art, 4 block worlds, 3 floating islands and 3 contour maps.

- Every picture covers 2560 × 1500 units. The timer shows the inner 1920 × 1080 whenever the window allows it, and the margin fills the rest, so there are no bars in full screen.
- `js/data/scenes.js` holds the trail and the stations of each picture in coordinates of the inner area.

The contour maps and some of the block worlds are computed from real elevation data: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS (Mapzen, with data from SRTM, USGS 3DEP, EU-DEM and [others](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). Trails and stations are artistic and not meant for navigation.

## Storage

- **As an artifact on claude.ai:** in the artifact's database.
- **Everywhere else:** in the browser's `localStorage`, so only in that browser and at that address.

The two are not synchronised.

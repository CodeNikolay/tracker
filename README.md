# My Tracker

Productivity app with a dashboard, nutrition tracker, training log, habits and a study timer. In English and German, with light, dark and seasonal themes.

## Getting started

The app needs no installation and no build step. Open `index.html` in a browser, or start a small web server in the project folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Entries belong to the address they were made at, so stay with one of the two ways.

## Structure

```
index.html            page frame, loads the styles and scripts
manifest.webmanifest  name, icons and colours of the installed app
service-worker.js     lets the installed app start without internet
icons/                icon of the app
supabase/             tables and rules of the database
css/
  themes.css          colours of all themes, light and dark
  base.css            typography, buttons, form fields
  layout.css          sidebar, page and columns
  components.css      cards, chips, meals, calendar, dropdown, settings
  charts.css          chart cards, plots, donuts
  timer.css           study timer
js/
  seasons.js          seasonal themes and when they are shown
  season-effects.js   snow, leaves, bats and so on behind the page
  preferences.js      appearance, language and sound settings, runs before the page is drawn
  i18n/               translate.js and the German texts
  utils.js            text, number and date helpers
  icons.js
  data/               foods, nutrients, exercises, pictures, sample data
  store.js            app state, reading and saving entries
  account/            signing in (account.js), exchange with the server (sync.js),
                      combining changes (merge.js), Supabase project (config.js)
  backup.js           file with all entries
  vendor/             library of Supabase
  installation.js     installing the app and saving its pictures on the device
  calculations.js     goals and everything derived from the entries
  components.js       building blocks shared by the views
  dropdown.js, calendar.js
  charts/             drawing.js draws, catalog.js lists all history charts
  motion/             shared by the seasonal effects and the pictures:
                      wind.js wind, pointer.js the breeze around the pointer
                      (seasonal effects only), pieces.js things that fall or drift,
                      flyers.js birds and bats, shapes.js their outlines
  timer/              study timer
    session.js        plan, elapsed time, logging
    route.js          position on the trail
    sound.js          background sound and signals, ambience.js creates the sounds
    picture.js        2D pictures, labels.js draws the names of the places
    model-scene.js    turnable 3D scenes
    timer.js          panel, opening and closing
  scene2d/            movement in the 2D pictures: sprites.js moves cut out parts,
                      effects.js draws water, light, smoke and animals, view.js plays them
  scene3d/            WebGL renderer: model loading, shaders, camera, sky,
                      life.js moves people, animals and flames, particles.js snow and smoke
  views/              one file per page
  render.js           draws the sidebar and the current view
  actions.js          everything the user can do
  app.js              events and start
images/               pictures of the study timer, each with a preview (`-small`)
  life/               the 2D pictures cut into layers and moving parts
pictures/             what moves in each 2D picture and how
models/               geometry and light of the 3D scenes
tools/worlds/         scripts that build the 3D scenes, not needed by the app
```

The scripts are plain files without modules, because browsers block modules when a page is opened directly from the disk. They share their top-level names and load in the order given in `index.html`.

How it works: a click on an element with `data-action="name"` runs the function of that name in `actions.js`. It changes the state or an entry and calls `render()`, which draws the current view again.

To add a chart, append an entry to `CHARTS` in `js/charts/catalog.js`. To add a page, create a file in `js/views/`, load it in `index.html` and register it in `js/render.js`.

The fonts are loaded from Google Fonts. Without an internet connection, system fonts are used.

## Installable app

On a web address with `https`, or on `localhost`, the tracker can be installed on phones and computers (a progressive web app). The settings show how. Installed or not, it then also starts without internet: with a connection every file comes from the server and a copy is kept, without one the copies are used. New versions therefore appear with the next start, there is no version number to raise. Pictures of the timer are kept once they have been shown, or all at once with a button in the settings.

Opened from the disk or as an artifact, the app works as before, only without these additions.

To put it online, any host for static files will do. There is no build command, the project folder itself is what is published. All paths are relative, so a subfolder works too.

Entries belong to the web address they were made at. If the address changes, they do not move along.

## Settings

The settings page is at the bottom of the sidebar. The choices are kept per browser, separate from the diary.

- **Appearance:** light, dark or like the browser (default), six themes, an own accent colour and six fonts. A theme is a set of colours in `css/themes.css` and an entry in `THEMES` in `js/preferences.js`.
- **Seasonal themes:** New Year, winter, Valentine's Day, spring, Easter, summer, autumn, Halloween and Christmas time. They change by date, or one is chosen for good. Two switches turn off the colours or only the effects. The effects move behind the content of the page, follow the wind and give way a little to the pointer: snow and petals are nudged aside, bats move off. What leaves the screen stays outside; new pieces come from above. The browser setting for reduced motion turns the effects off too. A season is an entry in `js/seasons.js` with colours in `css/themes.css`.
- **Language:** the browser decides at first. In the code, `t('Save')` returns the text in the chosen language; the English text is the key. German is in `js/i18n/german.js`, names of foods, places and so on in `german-names.js`. Entries are always saved with their English names.
- **Sound:** background sound, volume and signals of the timer.

## Study timer

By default a session has three hours of study in four rounds of 45 minutes, with three breaks of 10 minutes. Study time, break and rounds can be changed in the timer.

Most pictures have a hiking trail with a start, three checkpoints and a destination, for example a camp, a hut and a summit cross. The dot walks from one place to the next while you study and rests at a checkpoint during each break. The reading room, the campervan, the snow globe and the frozen island have no trail, there the scene itself plays.

While a session runs, the picture is also on the dashboard. Pause, resume and end are next to the clock, on the small picture and in full screen.

While a session runs, a quiet background sound plays that fits the picture, for example rain, waves or a campfire. It stops when the session is paused and returns when it goes on. Another sound, calm music or silence can be chosen. Short signals mark the start, a click on pause, the beginning of a break and its end (three equal beeps). All sounds are calculated in the browser. If the page is reloaded during a session, the browser allows sound again after the first click.

## Pictures

There are 59 pictures in eight groups: floating islands, little worlds, block worlds, landscapes, pixel art, contour maps, cosy evenings and paper cut. They are offered in the order of the list in `js/data/scenes.js`; the picture for a start without a choice is `DEFAULT_SCENE` in `js/timer/route.js`.

The block worlds, the floating islands, the treehouse, the reading room, the snow globe and the campervan are 3D scenes. Drag to turn and tilt them, use the mouse wheel or two fingers to zoom, or the arrow keys. Only the scene turns, the sky stands still. Without WebGL 2 their still picture is shown.

All pictures are alive as long as they can be seen, with or without a running session: fires flicker, rivers flow, windows light up, birds circle, trains pass. They only play and do not react to the pointer; only the seasonal effects of the dashboard do. With the browser setting for reduced motion they stand still.

- Every picture covers 2560 × 1500 units. The timer shows the inner 1920 × 1080 whenever the window allows it, and the margin fills the rest, so there are no bars in full screen.
- `js/data/scenes.js` holds the trail and the stations of each picture in coordinates of the inner area. For 3D scenes the trail in space is part of the model. `hidden` lists the parts of a trail behind a hill, where the dot cannot be seen.
- A 2D picture consists of a background and up to a few layers in front of it. Its file in `pictures/` lists the moving parts of each layer; the kinds are explained in `js/scene2d/sprites.js` and `effects.js`.

The contour maps and some of the block worlds are computed from real elevation data: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS (Mapzen, with data from SRTM, USGS 3DEP, EU-DEM and [others](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). Trails and stations are artistic and not meant for navigation.

## Storage

- **Without an account:** in the browser's `localStorage`, so only in that browser and at that address.
- **With an account:** in the Supabase project named in `js/account/config.js`, and as a copy on the device.
- **As an artifact on claude.ai:** in the artifact's database.

Entries made without an account can be added to an account after signing in. A backup file in the settings moves entries between all of these.

## Accounts

Anybody can create an account with an e-mail address and a password. The entries then belong to the account and are the same on every device. Accounts need the web address of the app, they are not offered when `index.html` is opened from the disk.

- Changes are saved on the device at once and sent about a second later. Without internet they follow as soon as there is a connection.
- Every document has a version number. If two devices have changed the same day, both changes are combined (`js/account/merge.js`).
- The rules in the database decide who may read what: every account only its own documents, visitors nothing. The key in the code is public by design. The secret key of the project must never be added to this repository.

Setting up a Supabase project:

1. Run `supabase/schema.sql` in the SQL editor. It can be run again after changes.
2. Under Authentication, URL Configuration, enter the address of the app as Site URL and as Redirect URL, for example `https://codenikolay.github.io/tracker/`.
3. For other users than the own team, set up an own SMTP server under Authentication, Emails. The built-in one only sends to members of the project.
4. Enter the project URL and the publishable key in `js/account/config.js`, and the contact of the operator for the privacy page.

To update the library, replace `js/vendor/supabase.js` with `dist/umd/supabase.js` from the npm package `@supabase/supabase-js`.

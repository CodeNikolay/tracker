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
tracker/
├── index.html                    page frame, loads the styles and scripts
├── manifest.webmanifest          name, icons and colours of the installed app
├── service-worker.js             lets the installed app start without internet
├── icons/                        icon of the app
├── supabase/
│   ├── schema.sql                tables and rules of the database
│   └── functions/estimate-meal/  estimates a meal with AI
├── css/
│   ├── themes.css                colours of all themes, light and dark
│   ├── base.css                  typography, buttons, form fields
│   ├── layout.css                sidebar, page and columns
│   ├── components.css            cards, chips, meals, dialogs, calendar, dropdown, settings
│   ├── charts.css                chart cards, plots, donuts
│   └── timer.css                 study timer
├── js/
│   ├── seasons.js                seasonal themes and when they are shown
│   ├── season-effects.js         snow, leaves, bats and so on behind the page, the breeze around the pointer
│   ├── preferences.js            appearance, language and sound settings, runs before the page is drawn
│   ├── i18n/
│   │   ├── translate.js          returns the texts in the chosen language
│   │   ├── german.js             German texts
│   │   └── german-names.js       German names of foods, places and so on
│   ├── utils.js                  text, number and date helpers
│   ├── data/
│   │   ├── foods.js              foods and nutrients
│   │   ├── training.js           exercises
│   │   ├── scenes.js             pictures
│   │   └── sample-data.js        sample data
│   ├── store.js                  app state, reading and saving entries
│   ├── account/
│   │   ├── account.js            signing in
│   │   ├── sync.js               exchange with the server, combining changes
│   │   └── config.js             Supabase project
│   ├── backup.js                 file with all entries
│   ├── vendor/                   libraries of Supabase and for barcodes
│   ├── installation.js           installing the app and saving its pictures on the device
│   ├── calculations.js           goals and everything derived from the entries
│   ├── food-database.js          own and shared foods, products by barcode, estimates
│   ├── nutrition-balance.js      averages over weeks and months, trends, what to eat next
│   ├── components.js             building blocks shared by the views, icons
│   ├── dropdown.js               dropdown in the style of the app
│   ├── dialog.js                 pop-up window
│   ├── charts/
│   │   ├── drawing.js            draws
│   │   └── catalog.js            lists all history charts
│   ├── motion.js                 shared by the seasonal effects and the pictures: wind, things that fall or drift, birds and bats, their outlines
│   ├── timer/                    study timer
│   │   ├── session.js            plan, elapsed time, logging, position on the trail
│   │   ├── ambience.js           creates the sounds
│   │   ├── sound.js              background sound and signals
│   │   ├── picture.js            2D pictures, names of the places
│   │   ├── model-scene.js        turnable 3D scenes
│   │   └── timer.js              panel, opening and closing
│   ├── scene2d/                  movement in the 2D pictures
│   │   ├── sprites.js            moves cut out parts
│   │   ├── effects.js            draws water, light, smoke and animals
│   │   └── view.js               plays them
│   ├── scene3d/                  WebGL renderer
│   │   ├── math.js               vectors and matrices
│   │   ├── model.js              model loading
│   │   ├── life.js               moves people, animals and flames
│   │   ├── particles.js          snow and smoke
│   │   ├── shaders.js            shaders
│   │   ├── renderer.js           drawing
│   │   └── view.js               camera, sky
│   ├── views/                    one file per page
│   │   ├── account.js            signing in, foods to approve
│   │   ├── dashboard.js          today, calendar, charts
│   │   ├── habits.js             habits
│   │   ├── meal-dialog.js        pop-ups for meals and own foods
│   │   ├── nutrition.js          meals, goals, suggestions
│   │   ├── profile.js            profile and goals
│   │   ├── settings.js           settings
│   │   ├── study.js              study time
│   │   └── training.js           training log
│   ├── render.js                 draws the sidebar and the current view
│   ├── actions.js                everything the user can do
│   └── app.js                    events and start
├── images/                       pictures of the study timer, each with a preview (`-small`)
│   └── life/                     the 2D pictures cut into layers and moving parts
├── pictures/                     what moves in each 2D picture and how
├── models/                       geometry and light of the 3D scenes
└── tools/worlds/                 scripts that build the 3D scenes, not needed by the app
```

The scripts are plain files without modules, because browsers block modules when a page is opened directly from the disk. They share their top-level names and load in the order given in `index.html`.

How it works: a click on an element with `data-action="name"` runs the function of that name in `actions.js`. It changes the state or an entry and calls `render()`, which draws the current view again.

To add a chart, append an entry to `CHARTS` in `js/charts/catalog.js`. To add a page, create a file in `js/views/`, load it in `index.html` and register it in `js/render.js`.

The fonts are loaded from Google Fonts. Without an internet connection, system fonts are used.

## Nutrition

A meal is put together in a pop-up from foods of the search, a photo, a barcode or a description. Nothing is saved before "Save".

- **Shared foods:** a food that somebody with an account creates can be used by that person at once. The app first asks if there is already a similar one. Everybody finds it as soon as an admin has approved it on the account page.
- **Barcodes** are read on the device. The product data comes from [Open Food Facts](https://world.openfoodfacts.org) (Open Database License).
- **Photos and descriptions** are estimated by Claude in the function `estimate-meal`. That needs an account. Each user has 15 estimates a day, all together 60, see `count_estimate` in `supabase/schema.sql`.

The page looks at two things: the selected day, and the balance over several days, weeks and months. All of this is calculated in `js/nutrition-balance.js` and leaves out today, because it is not over yet.

- **What still helps today:** fibre, vitamins and minerals below 70% on the selected day, with foods that are rich in them, and the protein that is missing.
- **What to eat in the next days:** the average of the last four logged days shows the gaps. The foods are chosen one after the other, so that each fills what the previous ones left open.
- **Trends:** averages of 7, 30 and 90 days. An arrow compares an average with the next longer one. Green is an increase, red a decrease.

To add a built-in food, append a line to `FOOD_TABLE` in `js/data/foods.js` and its German name in `js/i18n/german-names.js`.

## Installable app

On a web address with `https`, or on `localhost`, the tracker can be installed on phones and computers. The settings show how. It then also starts without internet: with a connection every file comes from the server and a copy is kept, without one the copies are used. New versions therefore appear with the next start.

To put the app online, publish the project folder as it is on any host for static files. Entries belong to the web address they were made at and do not move along if it changes.

## Settings

The choices are kept per browser, separate from the diary.

- **Themes:** a theme is a set of colours in `css/themes.css` and an entry in `THEMES` in `js/preferences.js`. A season is an entry in `js/seasons.js` with colours in `css/themes.css`. Without colours, like Christmas, it only adds its effect to the chosen theme.
- **Language:** in the code, `t('Save')` returns the text in the chosen language; the English text is the key. Entries are always saved with their English names.

## Study timer

By default a session has three hours of study in four rounds of 45 minutes, with three breaks of 10 minutes. Breaks count as study time, so this session is logged with 3 h 30 min. Only the time in which the timer is paused does not count. On pictures with a trail the dot walks from one place to the next while you study and rests at a checkpoint during each break.

Every round is logged with the times at which it was started, paused and ended. Two charts on the study page show how the study time is spread over the day, on the selected day and on average. An entry can be changed afterwards.

A quiet background sound plays while a session runs, and cosy music during its breaks. All sounds are calculated in the browser. If the page is reloaded during a session, the browser allows sound again after the first click.

## Pictures

The pictures are offered in the order of the list in `js/data/scenes.js`; the one for a start without a choice is `DEFAULT_SCENE` in `js/timer/session.js`. Without WebGL 2 the 3D scenes are shown as still pictures.

- Every picture covers 2560 × 1500 units. The timer shows the inner 1920 × 1080 whenever the window allows it, and the margin fills the rest.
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
- Every document has a version number. If two devices have changed the same day, both changes are combined (`js/account/sync.js`).
- The rules in the database decide who may read what: every account only its own documents, visitors nothing. The key in the code is public by design. The secret key of the project must never be added to this repository.

Setting up a Supabase project:

1. Run `supabase/schema.sql` in the SQL editor. It can be run again after changes.
2. Under Authentication, URL Configuration, enter the address of the app as Site URL and as Redirect URL, for example `https://codenikolay.github.io/tracker/`.
3. For other users than the own team, set up an own SMTP server under Authentication, Emails. The built-in one only sends to members of the project.
4. Enter the project URL and the publishable key in `js/account/config.js`.
5. Make your own account an admin, in the SQL editor with your address: `insert into public.admins select id from auth.users where email = 'name@example.com';`
6. For the estimates, create an Edge Function named `estimate-meal` with the content of `supabase/functions/estimate-meal/index.ts` and switch off "Verify JWT" in its settings, because the function checks the user itself. Then add the secret `ANTHROPIC_API_KEY` with a key from the [Claude Console](https://platform.claude.com). The secret `AI_MODEL` chooses another model. Without this step only photos and descriptions are missing.

To update the libraries, replace `js/vendor/supabase.js` with `dist/umd/supabase.js` from the npm package `@supabase/supabase-js`, and the files in `js/vendor/zxing/` with those from `zxing-wasm` (`dist/iife/reader/index.js` and `dist/reader/zxing_reader.wasm`).

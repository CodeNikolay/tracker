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
- `landscapes/`: 24 painted mountain pictures for the study timer, each with a preview image (`-small`)

The fonts Inter and Source Serif 4 are loaded from Google Fonts. Without an internet connection, system fonts are used.

## Storage

- **As an artifact on claude.ai:** in the artifact's database.
- **Everywhere else:** in the browser's `localStorage`, so only in that browser and at that address.

The two are not synchronised.

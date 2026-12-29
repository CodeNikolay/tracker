# Mein Tracker

Dunkle Produktivitäts-App mit Dashboard, Ernährungstracker, Training, Habits und Lern-Timer.

## Starten

Die App braucht keine Installation und keinen Build-Schritt. Im Projektordner einen kleinen Webserver starten:

```sh
python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen.

## Aufbau

- `index.html`: die ganze App (HTML, CSS und JavaScript)
- `landschaften/`: 24 gemalte Bergbilder für den Lern-Timer, jeweils mit Vorschaubild (`-klein`)

Die Schriften Inter und Source Serif 4 werden von Google Fonts geladen. Ohne Internet greifen Systemschriften.

## Speicherung

- **Als Artifact auf claude.ai:** in der Datenbank des Artifacts.
- **Überall sonst:** im `localStorage` des Browsers, also nur in diesem Browser und unter dieser Adresse.

Die beiden Speicher werden nicht miteinander abgeglichen.

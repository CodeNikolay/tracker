# Tools for the 3D scenes

These scripts build the files in `models/` and their still pictures. The app itself does not need them.

## Setup

Python 3.13 and Node.js. The first build of some block worlds downloads elevation data and keeps it in `.work/`.

```sh
cd tools/worlds
python3 -m venv .work/venv
.work/venv/bin/pip install -r requirements.txt
npm install -g playwright && npx playwright install chromium   # only for the still pictures
```

If Node.js does not find Playwright afterwards, set `NODE_PATH` to the output of `npm root -g`.

## Changing a scene

```sh
.work/venv/bin/python build.py block-winter          # writes models/block-winter.js
node render_stills.js block-winter                   # takes the still picture
.work/venv/bin/python update_scenes.py block-winter  # updates images/ and js/data/scenes.js
```

Without a name, `build.py` builds all scenes. `RAYS=24` gives a quick preview with coarse light, and `OUT=/some/folder/` writes the models to another folder.

The trail checks look for steps that are too high, things that stand on the trail and floating parts:

```sh
.work/venv/bin/python check_block_trails.py winter
.work/venv/bin/python check_isle_trails.py autumn
```

They take the names of the functions in `block_worlds.py` and `isles.py`. The end of a trail at a cross or flag is reported as blocked, and so are gates and lanterns above it.

## Files

| File | Content |
| --- | --- |
| `build.py` | list of all scenes |
| `solid.py` | faces, baked light, export |
| `low_poly.py` | ground, plants and buildings of the floating islands and little worlds |
| `carved_isles.py` | islands whose ground is shaped around the trail |
| `clearings.py` | changes to an island that leave everything else as it was |
| `isles.py` | the floating islands |
| `lodge.py`, `maple.py`, `rock_camp.py` | larger details of single islands |
| `little_worlds.py` | campervan, treehouse, reading room, snow globe |
| `blocks.py` | blocks, trees and houses of the block worlds |
| `first_block_worlds.py` | first version of the block worlds, still read for everything that has not changed |
| `block_trails.py` | trails that are sunk into the ground |
| `block_worlds.py`, `winter_ground.py` | the block worlds |
| `elevation.py`, `curves.py` | elevation data and noise, smooth curves |

## Good to know

- Coordinates are x to the right, y to the back and z upwards. The short keys such as `ro` or `g1` are colours; each scene sets them at its beginning.
- Trees and stones come from random numbers with a fixed start. An additional random number in the middle of a scene moves everything that follows, so new things use their own generator.
- The same scripts give the same geometry everywhere. The baked light can differ slightly between processors.
- Format the Python files with `black .`.

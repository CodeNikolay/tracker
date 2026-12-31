"""Builds 3D scenes: python build.py [model ...], without names all of them. Writes models/<model>.js."""

import sys
import block_worlds, isles, little_worlds

SCENES = {
    "floating-island": isles.night,
    "sky-temple": isles.sakura,
    "autumn-island": isles.autumn,
    "lighthouse-isles": isles.lights,
    "frost-island": isles.frost,
    "crystal-isle": isles.crystal,
    "camper-lake": little_worlds.camper,
    "treehouse": little_worlds.tree,
    "reading-room": little_worlds.library,
    "snow-globe": little_worlds.globe,
    "block-world": block_worlds.world,
    "block-harbour": block_worlds.harbour,
    "block-winter": block_worlds.winter,
    "block-temple": block_worlds.temple,
    "block-desert": block_worlds.mesa,
    "block-mushrooms": block_worlds.mush,
    "block-island": block_worlds.isle,
}
if __name__ == "__main__":
    names = sys.argv[1:] or list(SCENES)
    unknown = [n for n in names if n not in SCENES]
    if unknown:
        sys.exit(f"Unknown: {', '.join(unknown)}. Known: {', '.join(SCENES)}")
    for n in names:
        SCENES[n]()

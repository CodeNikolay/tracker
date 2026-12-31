"""Takes the still pictures from .work/ over into images/ and their trails into js/data/scenes.js.

    python update_scenes.py [model ...]

Run build.py and render_stills.js for the same models before.
"""

import json
import os
import re
import sys

import numpy as np
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from PIL import Image

from solid import WORK

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SCENES_FILE = os.path.join(ROOT, "js", "data", "scenes.js")
PREVIEW_AREA = (440, 280, 2120, 1225)  # in a picture that is 2560 wide


def read_json(name):
    with open(os.path.join(WORK, name)) as file:
        return json.load(file)


def hidden_parts(model, camera):
    """Shares of the trail that are covered in the still picture."""
    faces = np.load(os.path.join(WORK, f"{model}.geo.npy"))
    ground = EmbreeScene()
    TriangleMesh(ground, np.concatenate([faces[:, [0, 1, 2]], faces[:, [0, 2, 3]]]))
    with open(os.path.join(ROOT, "models", f"{model}.js")) as file:
        route = json.loads(re.search(r"  route: (.*),\n", file.read())[1])
    points = np.array(route) + [0, 0, 0.08]
    to_camera = np.array(camera) - points
    to_camera /= np.linalg.norm(to_camera, axis=1)[:, None]
    start = (points + to_camera * 0.15).astype(np.float32)
    is_covered = ground.run(start, to_camera.astype(np.float32)) >= 0

    # Short gaps between covered parts are closed, short covered parts are left out
    parts = []
    for index in np.flatnonzero(is_covered):
        if parts and index - parts[-1][1] < 7:
            parts[-1][1] = index
        else:
            parts.append([index, index])
    last = len(points) - 1
    return [
        [round(float(first / last), 3), round(float(end / last), 3)]
        for first, end in parts
        if end - first >= 9
    ]


def number(value):
    value = round(value, 4)
    return str(int(value)) if value in (0, 1) else str(value)


def quoted(text):
    return "'" + text.replace("'", "\\'") + "'"


def trail_text(stations, hidden, route):
    lines = ["    stations: ["]
    lines += [f"      {{ name: {quoted(s['name'])}, at: {number(s['at'])} }}," for s in stations]
    lines += ["    ],"]
    pairs = [f"[{first}, {end}]" for first, end in hidden]
    if len(pairs) == 1:
        lines += [f"    hidden: [{pairs[0]}],"]
    elif pairs:
        lines += ["    hidden: [", *(f"      {pair}," for pair in pairs), "    ],"]
    lines += ["    route: [", *(f"      [{round(x)}, {round(y)}]," for x, y in route), "    ],"]
    return "\n".join(lines) + "\n"


def update_scene(text, model):
    """Replaces the trail in the entry of the model and returns the new text and the scene id."""
    pattern = (
        r"  \{\n    id: '([^'\n]+)',\n    title: [^\n]*\n    group: [^\n]*\n"
        rf"    model: '{model}',\n    sound: [^\n]*\n"
        r"((?:(?!  \},\n)[^\n]*\n)*)"
    )
    entry = re.search(pattern, text)
    if not entry:
        sys.exit(f"{model} has no entry in js/data/scenes.js")
    placement = read_json(f"{model}.view.json")
    trail = ""
    if placement["route"]:
        hidden = hidden_parts(model, placement["camera"])
        trail = trail_text(read_json(f"{model}.st.json"), hidden, placement["route"])
    return text[: entry.start(2)] + trail + text[entry.end(2) :], entry[1]


def save_pictures(model, scene):
    picture = Image.open(os.path.join(WORK, f"{model}.png")).convert("RGB")
    target = os.path.join(ROOT, "images", scene)
    picture.save(f"{target}.webp", quality=84, method=6)
    scale = picture.width / 2560
    preview = picture.crop([round(value * scale) for value in PREVIEW_AREA])
    preview = preview.resize((400, 225), Image.LANCZOS)
    preview.save(f"{target}-small.webp", quality=82, method=6)


def main():
    pictures = [name for name in os.listdir(WORK) if name.endswith(".view.json")]
    models = sys.argv[1:] or sorted(name[: -len(".view.json")] for name in pictures)
    with open(SCENES_FILE) as file:
        text = file.read()
    for model in models:
        text, scene = update_scene(text, model)
        save_pictures(model, scene)
        print(model, "->", scene)
    with open(SCENES_FILE, "w") as file:
        file.write(text)


if __name__ == "__main__":
    main()

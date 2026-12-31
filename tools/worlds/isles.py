"""The floating islands."""

import sys
from lodge import *
from maple import *
from rock_camp import *


def clear(s, X, Y, q):
    "moves a point outwards until it is free of all islands"
    falls = [(l[0] + l[6], l[1] - l[2] - 0.6) for l in s.L if l[6] is not None]
    while any(math.hypot(X - l[0], Y - l[1]) < l[2] * 1.08 + q for l in s.L) or any(
        math.hypot(X - a, Y - b) < q + 1.0 for a, b in falls
    ):
        X *= 1.03
        Y *= 1.03
    return X, Y


def extras(s, seed, clouds=4, birds=4, chunks=5, veg="g1", cl=True, zc=(-3.6, -1.5), far=8.2):
    s.far = far
    r = np.random.default_rng(seed)
    s.core = len(s.q)
    for i in range(chunks):
        a = i * 6.283 / chunks + r.uniform(-0.4, 0.4)
        R = r.uniform(10.9, 11.6)
        X, Y, z, q = R * math.cos(a), R * math.sin(a), r.uniform(-4.5, -1), r.uniform(0.5, 1.1)
        X, Y = clear(s, X, Y, q + 0.3)
        with s.anim("float", at=(X, Y, z), height=0.16, tilt=1.5, seconds=9 + i, phase=i * 1.3):
            s.cone(X, Y, z, q, 0.28 * q, veg, 7, 0.7 * q)
            s.cone(X, Y, z, q, -1.5 * q, "u2", 7)
            (
                s.pine(X, Y, z + 0.25 * q, 0.8 * q, r)
                if r.random() < 0.6
                else s.bush(X, Y, z + 0.3 * q, q, r)
            )
    for i in range(clouds):
        a = i * 6.283 / clouds + 0.5 + r.uniform(-0.3, 0.3)
        R = r.uniform(9.5, 11)
        z, q = r.uniform(*zc), r.uniform(0.7, 1.05)
        s.cloud(*(clear(s, R * math.cos(a), R * math.sin(a), 2.3 * q)), z, q)
    for i in range(birds):
        s.bird(r.uniform(-7, 7), r.uniform(-7, 7), r.uniform(5, 7.5), 0.3, r.uniform(0, 3))


def ice_temple(s, X, Y):
    "temple in the grip of winter: walls of ice, roofs under thick snow, icicles and ice that has grown up around it"
    s.C.update(iw="#a8d3ee", iw2="#86b8de", id="#6f9fd0", ig="#c9f3ff", sn3="#f4f8ff", il="#8fe6ff")
    s.glow["il"] = 2.2
    z = s.g(X, Y) - 0.05
    r = np.random.default_rng(4)
    c = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    s.cone(X, Y, z - 0.02, 1.32, 0.1, "iw", 11, 1.22)
    for i in range(3):
        w = 0.74 - 0.17 * i
        q = z + 0.08 + i * 0.66
        s.bx(X - w, Y - w, q, 2 * w, 2 * w, 0.46, "iw")
        for a, b in c:
            s.bx(X + a * w - 0.055, Y + b * w - 0.055, q, 0.11, 0.11, 0.46, "iw2")
        for a in ((-0.45 * w, 0.45 * w) if i < 2 else (0,)):
            s.bx(X + a - 0.07, Y - w - 0.015, q + 0.1, 0.14, 2 * w + 0.03, 0.24, "il")
            s.bx(X - w - 0.015, Y + a - 0.07, q + 0.1, 2 * w + 0.03, 0.14, 0.24, "il")
        e = w + 0.26
        A = [(X + a * e, Y + b * e, q + 0.5) for a, b in c]
        U = [(X + a * (e + 0.02), Y + b * (e + 0.02), q + 0.6) for a, b in c]
        M = [(X + a * (w + 0.02), Y + b * (w + 0.02), q + 0.7) for a, b in c]
        B = [(X + a * (w - 0.2), Y + b * (w - 0.2), q + 0.86) for a, b in c]
        s.poly([(x, y, h - 0.04) for x, y, h in A][::-1], "id")
        for j in range(4):
            k = (j + 1) % 4
            for P, Q, m in ((A, U, "iw2"), (U, M, "sn3"), (M, B, "sn3")):
                s.quad(P[j], P[k], Q[k], Q[j], s.m(m))
            for t in np.arange(0.06, 1, 0.085 - 0.004 * i):
                t += r.uniform(-0.02, 0.02)
                x, y = [A[j][d] * (1 - t) + A[k][d] * t for d in (0, 1)]
                x, y = X + (x - X) * 0.975, Y + (y - Y) * 0.975
                s.cone(x, y, q + 0.5, r.uniform(0.022, 0.04), -r.uniform(0.1, 0.34), "ig", 4)
        s.poly(B, "sn3")
        for a, b in c:
            s.ball(X + a * e, Y + b * e, q + 0.6, 0.085, "sn3", 0, 0.7)
    top = z + 0.08 + 2 * 0.66 + 0.86
    s.cone(X, Y, top - 0.05, 0.13, 0.75, "ig", 6)
    s.ball(X, Y, top + 0.02, 0.17, "sn3", 1, 0.6)
    # frozen steps in front, drifts of snow and ice that climbs up the corners
    for j in range(3):
        s.bx(X - 0.3, Y - 1.02 - 0.14 * j, z, 0.6, 0.16, 0.22 - 0.06 * j, "ig")
    for a, b, h in ((-1, -1, 1.25), (1, 1, 1.5), (-1, 1, 1.05), (1, -1, 0.8)):
        for k in range(4):
            t = r.uniform(-0.28, 0.28, 2)
            x, y = X + a * 0.98 + t[0], Y + b * 0.98 + t[1]
            u = h * r.uniform(0.45, 1)
            s.cone(x, y, z - 0.1, 0.09, u, "ig" if k % 2 else "iw2", 5, 0.12)
            s.cone(x, y, z - 0.1 + u, 0.12, 0.26, "ig" if k % 2 else "iw2", 5)
    for a, b, q in ((-0.9, 0.2, 0.42), (0.95, -0.1, 0.36), (0.1, 1.0, 0.45)):
        s.ball(X + a, Y + b, z + 0.02, q, "sn3", 1, 0.55)
    s.light(X + 0.9, Y - 1.1, z + 0.5, 11, "#9fdcff", 0.9)
    s.light(X - 0.9, Y - 1.1, z + 0.5, 10, "#9fdcff", 0.7)
    s.light(X, Y + 1.2, z + 0.5, 7, "#9fdcff", 0.6)
    s.blocks.append((X, Y, 1.1))


Low.ice_temple = ice_temple


def night():
    s = Isles(dict(cl="#8f86c8", pa="#bfa081", pa2="#b39273", wf="#7fd8f0", st="#a79c9c"), 5)
    I = isle(
        0,
        0,
        10,
        [(-1.2, 2.9, 7.4, 2.75, 1.35), (4.3, 3.6, 3.7, 1.7, 1.5), (-5.9, 1.9, 2.4, 1.6, 1.5)],
        (1.6, -4.2, 2.7, 1.9),
        1.9,
        ((-2.4, -4.6, 1.1), (4.6, -1, 1.0)),
        snow=4.6,
    )
    s.places = [(0, 0, LEDGE, HEIGHT, 0.36, dict(cliff=True, floor=("ro2", "pa2", "pa", "ro2")))]
    up = climb(I, -78, -78 - 360 * 1.6, 2.1, 7.25, 56, k=1.25, rmin=0.32)
    s.plan(
        [I],
        [
            (-1.6, -5.6),
            (-2.6, -6.3),
            (-4.2, -6.0),
            (-5.4, -4.8),
            (-5.6, -3.4),
            (-4.4, -2.7),
            (-2.8, -2.5),
            (-1.4, -2.0),
            (0.4, -1.7),
            (2.2, -1.75),
            (3.7, -1.75),
            (5.0, -1.9),
            (5.9, -1.2),
            (5.6, -0.2),
            (4.4, 0.2),
            (3.2, -0.1),
            (1.6, -0.25),
        ]
        + up
        + [(-1.2, 2.86, 7.5)],
        pads=[(-1.2, 2.9, 0.34, 7.45), (-2.85, -0.55, 0.55, 2.65)],
    )
    s.stairs()
    s.kerb()
    s.hut(-2.35, -4.5)
    s.tower(-6.6, -3.5)
    s.hut(4.75, -0.9, 0.85)
    with s.dry():
        s.tent(-2.95, -0.6, 0.62, 0.5, fire=False)
    s.cross(-1.2, 2.9, 1)
    s.hut(-3, 7.4, 0.9, yaw=2.9)
    s.hut(7.2, 3.3, 0.8, yaw=1.6)
    z = -0.05
    [s.bx(0.2 + i * 0.16, -3.0 - 0 * i, z, 0.13, 0.5, 0.05, "w2") for i in range(6)]
    s.boat(1.6, -4.4, -0.05, 0.5, "rd", "wh")
    s.lantern(-1.4, -5, 0.5)
    s.lantern(-4.4, -5.5, 0.5)
    s.lantern(1.5, -1.9, 0.45)
    s.lantern(-4.5, -2.4, 0.45)
    for X, Y in ((1.9, -6.9),):
        for i in range(-5, 6):
            zz = 0.35 + 0.4 * math.cos(i / 5 * 1.4)
            s.bx(X + i * 0.17 - 0.08, Y - 0.3, zz - 0.1, 0.17, 0.6, 0.07, "w2", bottom=True)
        for Y_ in (-0.3, 0.3):
            [
                s.beam(
                    (X + i * 0.17, Y + Y_, 0.6 + 0.4 * math.cos(i / 5 * 1.4)),
                    (X + (i + 1) * 0.17, Y + Y_, 0.6 + 0.4 * math.cos((i + 1) / 5 * 1.4)),
                    0.04,
                    "wd",
                )
                for i in range(-5, 5)
            ]
    s.clearings = [lambda x, y: beyond((x, y), LEDGE)[0] < 0.42]
    s.forest(165, lambda X, Y, z, q, r: s.pine(X, Y, z, q, r))
    s.forest(50, s.bush, seed=5, near=0.3)
    s.forest(40, s.rock, seed=6, hi=4)
    s.forest(45, s.flower, seed=8, near=0.3)
    extras(s, 1)
    s.smoke(4)
    s.emit("fireflies", low=(-7, -8, 0.4), high=(7, 4, 2.2), count=36)
    print("felled", s.felled)
    rock_camp(s)
    s.done(
        "floating-island",
        [
            ("Lakeside cabin",),
            ("Forest tower", -5.6, -3.6),
            ("Pine lodge", 4.6, -1.8),
            ("Rock camp", -2.4, 0.15),
            ("Summit cross",),
        ],
        (-0.7, -0.55, 0.62),
        ("#ffb98a", 1.35),
        ("#8c90e8", "#6a5a98", 0.8),
        dict(
            top="#1c1b4d",
            bottom="#8a4f8f",
            glow="rgba(255, 150, 130, 0.28)",
            stars=170,
            orb=orb("#ffe7bd", 640, 210, 55, True),
        ),
    )


def autumn():
    s = Isles(
        {
            "ro": "#9a8f86",
            "ro2": "#b3a698",
            "ro3": "#857970",
            "g1": "#c9a24a",
            "g2": "#d9b65a",
            "g3": "#b58f40",
            "t1": "#d8582f",
            "t2": "#eb8f38",
            "t3": "#f2bf48",
            "pa": "#b98a5c",
            "pa2": "#ab7d52",
            "u1": "#8a6a55",
            "u2": "#9c7a60",
            "u3": "#755846",
            "rf": "#8f3f38",
            "wa": "#58b8d0",
            "wf": "#a8dcec",
            "hay": "#f0c860",
            "fl": "#e06a48",
        },
        7,
    )
    I = isle(
        0,
        0,
        10,
        [(3.2, 3.4, 6.9, 2.75, 1.3), (-2.8, 4.0, 5.0, 2.1, 1.4), (6.9, 1.0, 1.8, 1.4, 1.5)],
        (-3.6, -3.2, 2.6, 2.0),
        -3.2,
        ((0, -7, 1.4), (6.7, -4.6, 1.0), (-5.9, 0.2, 0.9)),
        snow=5.0,
        seed=33,
    )
    BX, BY, BA = -0.27, -0.93, math.radians(-63)
    G = (-6.0, -5.75)  # seat above the lake, old maple
    seat = [
        (
            0.66 * math.cos(t) * math.cos(BA) - 0.5 * math.sin(t) * math.sin(BA),
            0.66 * math.cos(t) * math.sin(BA) + 0.5 * math.sin(t) * math.cos(BA),
        )
        for t in np.linspace(0, 2 * math.pi, 9, endpoint=False)
    ]
    beside = lambda s: float(s.z[int(np.hypot(*(s.p - [BX, BY]).T).argmin())]) + 0.03
    s.places = [(BX, BY, seat, beside, 0.3)]
    up = climb(I, 232, 232 + 360 * 1.42, 2.3, 6.75, 56, k=1.2, rmin=0.3)
    s.plan(
        [I],
        [
            (1.2, -7.0),
            (2.6, -7.2),
            (4.4, -6.2),
            (5.6, -4.8),
            (5.0, -3.4),
            (3.4, -3.2),
            (1.6, -3.8),
            (0.2, -3.4),
            (-0.3, -2.0),
            (-1.6, -0.9),
            (-3.2, -0.5),
            (-4.4, 0.2),
            (-4.0, 1.1),
            (-2.8, 1.1),
            (-1.4, 0.8),
            (0, 0.75),
        ]
        + up
        + [(3.2, 3.36, 7.0)],
        pads=[(0.35, 1.75, 0.72, 2.15), (3.2, 3.4, 0.34, 6.95)],
    )
    s.stairs(tread="pa", riser="pa2", log="wd")
    s.fence(need=0.34)
    s.kerb(share=0.25)
    s.hut(-0.2, -7.4, 1.05)
    s.hut(6.7, -4.6, 0.9)
    s.hut(0.3, 1.85, 0.62)
    s.flag(3.2, 3.42, 1)
    s.hut(-6, 6.4, 0.9, yaw=2.5)
    # windmill
    X, Y = -5.75, 0.35
    z = s.g(X, Y)
    s.cone(X, Y, z - 0.2, 0.62, 1.7, "wh", 8, 0.42)
    s.cone(X, Y, z + 1.5, 0.52, 0.5, "rf", 8)
    s.blocks.append((X, Y, 0.8))
    c = np.array([X + 0.35, Y - 0.5, z + 1.35])
    ax = np.array([0.57, -0.82, 0])
    ax /= np.linalg.norm(ax)
    for i in range(4):
        with s.anim("turn", at=c, axis=ax, seconds=14):
            a = 0.5 + i * 1.5708
            d = np.array([math.cos(a) * 0.82, math.sin(a) * 0.57, math.sin(a) * 0.0]) + 0
            e = np.array([math.cos(a) * 0.8, math.cos(a) * 0.56, math.sin(a)])
            p = c + e * 1.05
            s.beam(c, p, 0.05, "wd")
            n = np.array([-math.sin(a) * 0.8, -math.sin(a) * 0.56, math.cos(a)]) * 0.22
            s.quad(*[tuple(v) for v in (c + e * 0.25, p, p + n, c + e * 0.25 + n)], s.m("hay"))
    s.beam((X, Y, z + 1.35), tuple(c), 0.09, "wd")
    s.bx(X - 0.13, Y - 0.64, z, 0.26, 0.1, 0.5, "wd")
    s.string((X + 0.3, Y - 0.62, z + 0.55))
    s.light(X, Y - 1, z + 0.5, 20)
    for X, Y in ((-1.6, -6.3), (-2.2, -7.2), (-1.2, -8.3), (2.2, -8.3)):
        z = s.g(X, Y)
        s.cone(X, Y, z, 0.24, 0.28, "hay", 9, 0.22)
        s.cone(X, Y, z + 0.28, 0.22, 0.18, "hay", 9, 0.08)
        s.blocks.append((X, Y, 0.35))
    for i in range(14):
        X, Y = 0.9 + 0.38 * (i % 7), -8.0 - 0.36 * (i // 7)
        z = s.g(X, Y)
        z == z and s.free(X, Y, -0.1) and s.ball(X, Y, z + 0.05, 0.1, "or", 0, 0.75) if 0 else None
    s.C["pum"] = "#f0822e"
    for X, Y in (
        (0.9, -7.9),
        (1.2, -8.2),
        (1.5, -7.9),
        (0.7, -8.3),
        (1.1, -8.6),
        (1.6, -8.4),
        (-1.3, -7.0),
    ):
        z = s.g(X, Y)
        s.ball(X, Y, z + 0.07, 0.12, "pum", 0, 0.75)
        s.blocks.append((X, Y, 0.2))
    s.boat(-3.8, -3.4, -0.05, 1.0, "bl")
    s.lantern(2.3, -6.9)
    s.lantern(1.9, -3.4)
    s.lantern(-3.8, 0.7)
    with s.dry():
        s.bench(-1.0, -2.2, 1.2)
    s.clearings = [
        (*G, 1.85),
        (-5.2, -7.3, 1.35),
        (-3.2, -6.75, 1.0),
        (-2.3, -6.75, 0.45),
        (-4.5, -6.6, 0.8),
        (BX, BY, 0.72),
    ]
    s.forest(175, s.round, seed=9)
    s.forest(40, s.bush, seed=5, near=0.3)
    s.forest(40, s.rock, seed=6, hi=4)
    s.forest(45, s.flower, seed=8, near=0.3)
    extras(s, 4)
    s.smoke(4)
    s.emit("leaves", low=(-9, -9, -2), high=(9, 9, 6), count=110)
    print("felled", s.felled)
    maple(s, *G, 0.24)
    harvest(s, *G, s.g2)
    covered_bridge(s, -3.2, -6.72, 2.1, 0, s.g2, -0.08)
    flagstones(s, [(-1.05, -7.1), (-1.5, -6.75), (-1.75, -6.7)], s.g2)
    flagstones(s, [(-4.72, -6.72), (-4.75, -6.3), (-4.72, -5.75), (-4.8, -5.45)], s.g2, seed=9)
    flagstones(s, [(-4.85, -6.95), (-5.05, -7.25), (-5.1, -7.5)], s.g2, seed=10)
    lake_seat(s, BX, BY, BA, beside(s), s.g2)
    for m in s.motions:  # the old maple is tall, birds pass above it
        if m["motion"] == "fly" and m["center"][2] < 6.7:
            m["center"][2] = round(m["center"][2] + 1.25, 3)
    s.done(
        "autumn-island",
        [
            ("Orchard farm",),
            ("Golden lodge", 5.6, -4.8),
            ("Old windmill", -4.4, 0.3),
            ("Saddle hut", 0.3, 0.9),
            ("Summit flag",),
        ],
        (-0.65, -0.55, 0.6),
        ("#ffe0b0", 1.6),
        ("#cfe0f6", "#c8a888", 0.72),
        dict(
            top="#6fb0d8",
            middle="#d9dbe0",
            bottom="#ffe2b4",
            clouds=True,
            orb=orb("#fff8dc", 560, 190, 56),
        ),
        lamps=0.15,
    )


def frost():
    s = Low(
        {
            "ro": "#6f86b0",
            "ro2": "#8aa0c8",
            "ro3": "#5c7099",
            "g1": "#eaf1fc",
            "g2": "#d8e4f8",
            "g3": "#f7faff",
            "sd": "#c4d8f0",
            "wa": "#8fd8f0",
            "wf": "#d0f0ff",
            "t1": "#2f6f7a",
            "t2": "#3d8490",
            "t3": "#4a94a0",
            "pa": "#e09a62",
            "u1": "#56689a",
            "u2": "#6a7db0",
            "u3": "#475788",
            "rf": "#c8483c",
            "te": "#ffb14a",
            "cl": "#a8b4e4",
            "ic": "#bfeaff",
            "gd": "#f5c04e",
        },
        5,
    )
    LX, LY, LA = -7.15, -0.35, 0.36
    CX, CY = 7.3, -3.62
    fr = lambda d, x=0: (
        LX + x * math.cos(LA) + d * math.sin(LA),
        LY + x * math.sin(LA) - d * math.cos(LA),
    )
    s.land(
        0,
        0,
        10,
        [(1.0, 3.0, 8.4, 2.6, 1.2), (-3.4, 2.6, 5.0, 1.6, 1.4), (5.2, 2.6, 4.2, 1.6, 1.3)],
        (3.8, -4.0, 2.8, 2.1),
        None,
        ((0.8, -7.6, 1.0), (0.4, -3.2, 0.7), (-7.3, -0.3, 1.2)),
        snow=3.4,
        seed=12,
        level=((LX, LY, 1.75, 0.24), (*fr(2.6), 1.75, 0.22), (CX + 0.3, CY + 0.2, 1.4, 0.13)),
    )
    s.trail(
        [
            (-0.6, -7.5),
            (-2.4, -7.4),
            (-3.8, -6.4),
            (-3.0, -5.2),
            (-1.4, -4.8),
            (-0.6, -3.8),
            (-1.8, -3.0),
            (-3.8, -3.0),
            (-5.6, -2.4),
            (-6.2, -1.2),
            (-5.0, -0.4),
            (-3.4, -0.5),
            (-1.8, -0.9),
            (0.2, -1.2),
            (2.2, -1.2),
            (3.8, -0.8),
            (4.2, 0.1),
            (3.0, 0.4),
            (1.6, 0.2),
            (0.2, 0.3),
            (-0.4, 0.9),
            (0.4, 1.3),
            (1.6, 1.2),
            (2.1, 1.7),
            (1.2, 1.9),
            (0.6, 2.2),
            (1.0, 2.6),
            (1.0, 2.95),
        ],
        draw=False,
    )
    s.hut(0.75, -7.5, 1.0, snow="g3")
    s.hut(0.35, -3.35, 0.72, snow="g3")
    with s.dry():
        s.tent(5.05, 0.35, 0.75, -0.5)
    s.hut(-4, 6.4, 0.9, yaw=2.8, snow="g3")
    with s.dry():
        s.ice_temple(-7.3, -0.4)
    for X, Y in (
        (-0.4, -6.9),
        (-3.6, -6.9),
        (-2.3, -4.6),
        (-4.8, -2.4),
        (1.6, -1.6),
        (1.4, -4.7),
        (3.8, -6.4),
        (6.4, -4.6),
    ):
        s.lantern(X, Y, 0.5)
    s.C.update(or_="#f0822e", tq="#3ab0a8")
    X, Y = -1.3, -6.7
    z = s.g(X, Y)
    [s.ball(X, Y, z + a, b, "g3", 1) for a, b in ((0.17, 0.24), (0.5, 0.17), (0.75, 0.12))]
    s.cone(X, Y, z + 0.84, 0.13, 0.03, "dk", 8, 0.12)
    s.cone(X, Y, z + 0.85, 0.08, 0.16, "dk", 8, 0.08)
    s.beam((X - 0.03, Y - 0.1, z + 0.76), (X - 0.08, Y - 0.28, z + 0.74), 0.035, "or_")
    s.blocks.append((X, Y, 0.4))
    for i, (X, Y, c) in enumerate(((3.2, -4.2, "rd"), (4.4, -3.4, "yl"), (4.6, -4.8, "tq"))):
        s.skater(
            X,
            Y,
            c,
            (3.8 + 0.25 * (i - 1), -4.0 + 0.3 * (i - 1)),
            (1.75 - 0.3 * i, 1.2 - 0.15 * i),
            21 + 5 * i,
            i * 2.1,
        )
    # room for the house, its forecourt and the fire at the lake
    s.clearings = [
        lambda x, y: abs((x - LX) * math.cos(LA) + (y - LY) * math.sin(LA) - 0.15) < 1.95
        and -4.1 < -(x - LX) * math.sin(LA) + (y - LY) * math.cos(LA) < 1.85,
        (*fr(4.4, 0.1), 0.95),
        (CX, CY, 1.35),
        (CX + 0.95, CY + 0.75, 0.95),
    ]
    r = np.random.default_rng(2)
    [
        s.crystal(*p, s.g(*p), 1.0, r, ("ic", "wa"))
        for p in ((7.4, -1.6), (7.9, -2.1), (-8.2, -3.2), (-7.7, 3.2), (6.6, 5.2), (1.8, 7.6))
    ]
    s.forest(150, lambda X, Y, z, q, r: s.pine(X, Y, z, q, r, snow="g3"), seed=12)
    s.forest(40, s.rock, seed=6, hi=4)
    extras(s, 2)
    s.smoke(4)
    s.emit("snow", low=(-10, -10, -5), high=(10, 10, 11), count=300)
    print("felled", s.felled)
    f = lodge(s, LX, LY, 0.24, LA)
    forecourt(s, f, s.g)
    campsite(s, CX, CY, s.g)
    s.tent(CX + 1.02, CY + 0.66, 0.8, math.radians(-57), fire=False)
    s.done(
        "frost-island",
        None,
        (-0.75, -0.45, 0.5),
        ("#ffb9a0", 1.25),
        ("#9db4f8", "#8890c8", 0.72),
        dict(top="#16245c", bottom="#e08fa8", stars=190, orb=orb("#fff3d6", 560, 210, 52, True)),
    )


def sakura():
    s = Isles(
        {
            "st2": "#b9aeb0",
            "ch": "#cfc4c0",
            "g1": "#8fc46a",
            "g2": "#a4d27c",
            "g3": "#7db35c",
            "t1": "#f7a8c4",
            "t2": "#fbc6d8",
            "t3": "#ee8cb0",
            "ro": "#a49aa8",
            "ro2": "#b8aebc",
            "ro3": "#91879a",
            "u1": "#8a7488",
            "u2": "#9c8598",
            "u3": "#776276",
            "rf": "#3f4a6e",
            "ho": "#fdf3e4",
            "red": "#d1453b",
            "wa": "#6fd0dc",
            "wf": "#c4f0f4",
            "pa": "#d9c3a2",
            "pa2": "#cdb592",
            "bam": "#6fae58",
            "ba2": "#8cc470",
            "gd": "#f5c04e",
            "fl": "#ffffff",
        },
        5,
    )
    A = isle(
        -5.2,
        -5.0,
        5.1,
        [(-2.6, 2.4, 1.8, 1.3, 1.6)],
        (1.0, 0.6, 1.7, 1.2),
        1.0,
        ((-2.3, -1.4, 1.1),),
        depth=5.5,
        seed=3,
        fall=5,
    )
    B = isle(
        6.0,
        -4.2,
        4.0,
        [(2.6, 1.5, 1.7, 1.15, 1.6)],
        None,
        None,
        ((-0.2, -0.3, 1.2),),
        depth=4.6,
        z0=0.55,
        seed=4,
    )
    C = isle(
        0.4,
        5.6,
        5.7,
        [(0, 0.9, 3.0, 2.9, 3.2)],
        None,
        None,
        ((0, 0.9, 2.0),),
        depth=6.5,
        z0=1.2,
        seed=8,
    )
    D = isle(-7.7, 3.2, 2.1, (), None, None, ((0, 0, 1),), depth=3, z0=0.5, seed=9)
    s.plan(
        [A, B, C, D],
        [
            (-6.2, -9.0),
            (-6.0, -7.8),
            (-6.2, -6.6),
            (-5.4, -6.0),
            (-4.2, -5.95),
            (-2.6, -6.0),
            (-1.0, -5.5),
            (0.6, -5.1),
            (2.2, -5.0),
            (3.4, -5.4),
            (4.8, -5.85),
            (6.0, -5.9),
            (7.2, -5.5),
            (7.6, -4.3),
            (7.0, -3.0),
            (5.8, -2.3),
            (4.7, -1.4),
            (3.9, -0.3),
            (3.1, 1.0),
            (2.2, 1.7),
            (0.6, 1.5),
            (-1.0, 1.35),
            (-2.8, 1.6),
            (-3.9, 2.3),
            (-3.7, 3.05, 1.55),
            (-2.6, 3.15, 1.95),
            (-1.3, 2.95, 2.65),
            (-0.2, 2.85, 3.2),
            (0.45, 3.1, 3.35),
            (0.65, 3.75, 3.8),
            (0.4, 4.55, 4.45),
        ],
        wd=(0.2, 0.19, 0.23),
        steep=0.8,
        steps=0.36,
        pads=[(0.4, 6.5, 1.95, 4.45)],
    )
    s.stairs(rise=0.075, tread="ch", riser="st", cheek="st2")
    s.slabs()
    s.bridges()
    s.kerb(ks=("st", "ro2"), share=0.3)

    def torii(X, Y, q=1.0, yaw=0, z=None):
        z = s.g(X, Y) if z is None else z
        a = (X, Y)
        for b in (-0.55, 0.55):
            s.bx(
                X + b * q - 0.05 * q,
                Y - 0.05 * q,
                z - 0.2,
                0.1 * q,
                0.1 * q,
                1.3 * q + 0.2,
                "red",
                yaw,
                a,
            )
        s.bx(
            X - 0.8 * q, Y - 0.05 * q, z + 0.85 * q, 1.6 * q, 0.1 * q, 0.1 * q, "red", yaw, a, True
        )
        s.bx(
            X - 0.95 * q,
            Y - 0.08 * q,
            z + 1.2 * q,
            1.9 * q,
            0.16 * q,
            0.12 * q,
            "red",
            yaw,
            a,
            True,
        )
        s.bx(
            X - 1.02 * q, Y - 0.1 * q, z + 1.32 * q, 2.04 * q, 0.2 * q, 0.07 * q, "rf", yaw, a, True
        )

    torii(-6.05, -8.2, 1.1)
    torii(2.75, 1.35, 0.9, 0.75)
    torii(-3.05, 3.12, 0.95, 1.45, 1.72)
    X, Y = 0.4, 6.5
    z = s.g(X, Y) - 0.05  # pagoda
    s.bx(X - 1.5, Y - 1.5, z - 0.2, 3, 3, 0.32, "st")
    z += 0.12
    for i in range(5):
        w = 1.05 - 0.15 * i
        q = z + i * 0.86
        s.bx(X - w, Y - w, q, 2 * w, 2 * w, 0.6, "ho")
        for a in (-1, -0.34, 0.34, 1):
            [
                s.bx(X + a * (w - 0.04) - 0.04, Y - w - 0.02, q, 0.08, 2 * w + 0.04, 0.6, "red"),
                s.bx(X - w - 0.02, Y + a * (w - 0.04) - 0.04, q, 2 * w + 0.04, 0.08, 0.6, "red"),
            ]
        for a in (-0.67, 0, 0.67):
            [
                s.bx(X + a * w - 0.09, Y - w - 0.012, q + 0.14, 0.18, 2 * w + 0.024, 0.3, "li"),
                s.bx(X - w - 0.012, Y + a * w - 0.09, q + 0.14, 2 * w + 0.024, 0.18, 0.3, "li"),
            ]
        e = w + 0.42
        c = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        A = [(X + a * e, Y + b * e, q + 0.66) for a, b in c]
        M = [(X + a * (w + 0.05), Y + b * (w + 0.05), q + 0.72) for a, b in c]
        B = [(X + a * (w - 0.2), Y + b * (w - 0.2), q + 0.9) for a, b in c]
        s.poly([(p[0], p[1], q + 0.6) for p in A][::-1], "red")
        for j in range(4):
            k = (j + 1) % 4
            s.quad((*A[j][:2], q + 0.6), (*A[k][:2], q + 0.6), A[k], A[j], s.m("rf"))
            s.quad(A[j], A[k], M[k], M[j], s.m("rf"))
            s.quad(M[j], M[k], B[k], B[j], s.m("rf"))
        s.poly(B, "rf")
        [s.string((*p[:2], q + 0.5)) for p in A]
        for a, b in c:
            s.light(X + a * (w + 0.3) * (a == b), Y + b * (w + 0.3) * (a != b), q + 0.35, 7, size=0)
    s.cone(X, Y, z + 4.2, 0.1, 1.1, "gd", 6)
    s.blocks.append((X, Y, 1.7))

    def tea(X, Y, q, yaw=0):
        s.gable(
            X,
            Y,
            s.g(X, Y),
            1.6 * q,
            1.2 * q,
            0.75 * q,
            "ho",
            "rf",
            yaw,
            0.6,
            0.3,
            chimney=False,
            trim="wd",
        )

    tea(-7.6, -6.4, 0.95, 0.2)
    tea(5.8, -4.45, 0.95)
    tea(-7.7, 3.4, 0.8, -0.6)
    for X, Y in (
        (-6.8, -7.6),
        (-5.2, -7.2),
        (-5.3, -5.55),
        (-2.9, -6.4),
        (4.2, -6.1),
        (6.6, -6.35),
        (8.0, -3.8),
        (4.9, -2.0),
        (-1.0, 0.9),
        (-4.3, 2.7),
        (2.6, 2.1),
    ):
        s.lantern(X, Y, 0.4)
    for X, Y in ((-4.5, -4.6), (-3.7, -4.0), (-4.9, -4.1)):
        s.cone(X, Y, -0.07, 0.16, 0.02, "t1" if 0 else "g1", 7, 0.16)
        s.ball(X + 0.03, Y, 0.0, 0.06, "t1", 0)
    s.C["koi"] = "#ff8a3a"
    for i, (X, Y) in enumerate(((-4.0, -4.7), (-3.6, -4.5), (-4.2, -4.2))):
        with s.anim(
            "skate",
            at=(X, Y, -0.06),
            center=(-4.15, -4.35, -0.06),
            radii=(1.15 - 0.25 * i, 0.7 - 0.12 * i),
            seconds=26 + 6 * i,
            phase=i * 2.2,
        ):
            s.ball(X, Y, -0.06, 0.09, "koi", 1, 0.3)
            s.tri(
                (X - 0.06, Y, -0.045),
                (X - 0.2, Y + 0.06, -0.045),
                (X - 0.2, Y - 0.06, -0.045),
                s.m("koi"),
            )

    def ch(X, Y, z, q, r):
        s.round(X, Y, z, q * 1.15, r, p=(0.42, 0.38, 0.2))

    def bam(X, Y, z, q, r):
        h = r.uniform(1.0, 1.7)
        s.cone(X, Y, z - 0.1, 0.035, h, "bam", 4, 0.03)
        [
            s.ball(X + r.normal(0, 0.1), Y + r.normal(0, 0.1), z + h * a, 0.14, "ba2", 0, 0.6)
            for a in (0.6, 0.8, 1)
        ]

    s.forest(24, bam, seed=4, isle=3, near=0.3)
    s.forest(40, ch, seed=9, isle=0)
    s.forest(26, ch, seed=9, isle=1, hi=2.5)
    s.forest(48, ch, seed=9, isle=2, hi=2.4)
    s.forest(14, bam, seed=4, isle=1, near=0.3, hi=3)
    s.forest(80, s.flower, seed=8, near=0.25, hi=5)
    s.forest(40, s.rock, seed=6, hi=4)
    r = np.random.default_rng(1)
    s.emit("petals", low=(-9, -8, -3), high=(9, 9, 7), count=170)
    extras(s, 6, 5, 5, 4, far=11.3)
    s.done(
        "sky-temple",
        [
            ("First gate",),
            ("Koi garden", -4.2, -5.95),
            ("Tea house", 5.8, -5.9),
            ("Cherry terrace", -1.0, 1.35),
            ("Sky pagoda",),
        ],
        (-0.6, -0.62, 0.62),
        ("#ffe8cc", 1.5),
        ("#d4e2fc", "#d0b0c4", 0.76),
        dict(top="#79b4ec", bottom="#ffdbe4", clouds=True, orb=orb("#fff6e0", 560, 170, 54)),
        lamps=0.2,
    )


def lights():
    s = Isles(
        {
            "pa": "#cfae7e",
            "pa2": "#c2a072",
            "rp": "#e8dcc4",
            "g1": "#5fa584",
            "g2": "#74b894",
            "g3": "#4d9274",
            "ro": "#8c7a84",
            "ro2": "#a08c94",
            "ro3": "#776671",
            "u1": "#6c5660",
            "u2": "#7f6771",
            "u3": "#59454f",
            "wa": "#4fb8d0",
            "wf": "#bfe8f0",
            "rf": "#c8503e",
            "cl": "#ffc8b0",
            "fl": "#c890e8",
            "ho": "#fdf0dc",
            "gd": "#f5c04e",
            "bl": "#4a80a8",
        },
        5,
    )
    A = isle(
        -5.6,
        -4.4,
        4.4,
        [(-2, 1.6, 1.4, 1.2, 1.6)],
        None,
        None,
        ((0.4, 0.2, 1.2),),
        depth=4.8,
        seed=13,
    )
    B = isle(
        3.6,
        -5.0,
        3.4,
        (),
        (0.7, -0.6, 1.5, 1.1),
        0.7,
        ((-1.2, 1.2, 0.9),),
        depth=4,
        z0=0.35,
        seed=14,
        fall=4,
    )
    C = isle(
        7.2,
        3.3,
        3.5,
        [(1.7, 0.5, 2.4, 1.2, 1.5)],
        None,
        None,
        ((-1.0, -0.7, 0.95),),
        depth=4.4,
        z0=0.8,
        seed=15,
    )
    D = isle(
        -2.4,
        4.8,
        5.0,
        [(-0.6, 1.0, 4.4, 2.55, 2.6)],
        None,
        None,
        ((3.4, 1.6, 0.8),),
        depth=6.4,
        z0=1.2,
        seed=16,
    )
    E = isle(-9.8, 1.4, 1.7, (), None, None, ((0, 0, 0.8),), depth=2.6, z0=1.0, seed=17)
    up = climb(D, -28, -90 - 360, 0.75, 4.45, 60, rmin=1.2)
    s.plan(
        [A, B, C, D, E],
        [
            (-6.6, -6.8),
            (-5.4, -6.0),
            (-4.2, -5.4),
            (-2.6, -5.2),
            (-0.4, -5.1),
            (1.2, -4.9),
            (2.2, -4.6),
            (3.0, -3.9),
            (4.2, -3.5),
            (4.9, -2.5),
            (5.4, -1.2),
            (6.1, 0.4),
            (7.1, 1.3),
            (7.4, 2.5),
            (6.9, 3.7),
            (5.6, 4.1),
            (4.2, 4.1),
            (2.4, 4.1),
            (1.0, 4.0),
        ]
        + up
        + [(-3.0, 4.95, 5.78)],
        wd=(0.2, 0.19, 0.18),
        pads=[(-3.0, 5.8, 1.1, 5.75)],
    )
    s.stairs()
    s.bridges()
    s.fence(post="wd", rail="rp", rope=True)
    s.kerb(share=0.3)
    s.hut(-5.2, -4.2, 1.1)
    s.hut(-7.8, -4.9, 0.85, yaw=0.9, roof="bl")
    s.hut(2.25, -3.3, 0.9, roof="bl")
    s.tent(6.0, 2.75, 0.66, 0.1, "gd")
    s.hut(-9.8, 1.5, 0.75, yaw=-0.8)
    s.hut(1.1, 6.5, 0.8, yaw=0.6)
    X, Y = -3.0, 5.8
    z = s.g(X, Y) - 0.1
    R = 0.74  # lighthouse
    for i in range(6):
        a, b = R - 0.055 * i, R - 0.055 * (i + 1)
        s.cone(X, Y, z + i * 0.62, a, 0.62, "rf" if i % 2 else "ho", 12, b, 0)
    for i, a in ((1, 0), (2, 1.6), (3, 3.1), (4, 4.7), (1, 3.1), (3, 0.2)):
        r_ = R - 0.055 * i - 0.02
        x, y = X + r_ * math.cos(a), Y + r_ * math.sin(a)
        s.bx(x - 0.09, y - 0.09, z + i * 0.62 + 0.1, 0.18, 0.18, 0.28, "li", a, (x, y))
    zt = z + 3.72
    s.cone(X, Y, zt, 0.62, 0.08, "dk", 12, 0.62, cap=True)
    [
        s.beam(
            (X + 0.58 * math.cos(a), Y + 0.58 * math.sin(a), zt + 0.08),
            (X + 0.58 * math.cos(a), Y + 0.58 * math.sin(a), zt + 0.34),
            0.03,
            "dk",
        )
        for a in np.arange(0, 6.28, 0.524)
    ]
    [
        s.beam(
            (X + 0.58 * math.cos(a), Y + 0.58 * math.sin(a), zt + 0.33),
            (X + 0.58 * math.cos(a + 0.524), Y + 0.58 * math.sin(a + 0.524), zt + 0.33),
            0.03,
            "dk",
        )
        for a in np.arange(0, 6.28, 0.524)
    ]
    s.cone(X, Y, zt + 0.08, 0.32, 0.55, "li", 10, 0.32)
    s.cone(X, Y, zt + 0.63, 0.46, 0.42, "rf", 12)
    s.ball(X, Y, zt + 1.08, 0.07, "gd", 0)
    s.light(X + 0.9, Y - 0.9, zt + 0.4, 60, "#ffd08a", 0)
    s.light(X - 0.9, Y + 0.9, zt + 0.4, 60, "#ffd08a", 0)
    s.glows.append((X, Y, zt + 0.35, 3.2, "#ffd08a"))
    s.flick[rk((X, Y, zt + 0.35))] = "beacon"
    s.bx(X - 0.15, Y - 0.8, z, 0.3, 0.12, 0.55, "wd")
    s.string((X + 0.25, Y - 0.8, z + 0.6))
    s.blocks.append((X, Y, 1.1))
    for X, Y in ((-6.0, -6.9), (-3.6, -5.8), (3.5, -3.3), (7.8, 1.55), (1.5, 3.55), (5.0, 4.6)):
        s.lantern(X, Y, 0.48)
    s.bench(1.75, -5.75, 1.45)
    r = np.random.default_rng(3)
    [
        (s.round(x, y, s.g(x, y), q, r, p=(0.5, 0.45, 0.05)), s.blocks.append((x, y, 0.35)))
        for x, y, q in ((1.1, -5.35, 1.05), (1.35, -6.5, 0.95))
    ]
    s.boat(4.4, -5.5, 0.3, 0.4, "rd", "wh", 0.8)
    # airship with basket
    X, Y, z = 8.2, -2.4, 6.6
    k = 12
    ship = dict(at=(X, Y, z), height=0.22, drift=(0.5, 0.35), tilt=2, seconds=17, phase=1)
    for i in range(k):
        with s.anim("float", **ship):
            a, b = i * 2 * math.pi / k, (i + 1) * 2 * math.pi / k
            pr = [
                (0.12, -1.15),
                (0.62, -0.75),
                (0.98, -0.1),
                (1.0, 0.35),
                (0.72, 0.85),
                (0.02, 1.1),
            ]
            for (r1, h1), (r2, h2) in zip(pr, pr[1:]):
                s.quad(
                    (X + r1 * math.cos(a), Y + r1 * math.sin(a), z + h1),
                    (X + r1 * math.cos(b), Y + r1 * math.sin(b), z + h1),
                    (X + r2 * math.cos(b), Y + r2 * math.sin(b), z + h2),
                    (X + r2 * math.cos(a), Y + r2 * math.sin(a), z + h2),
                    s.m(("rf", "ho", "gd")[i % 3]),
                )
    with s.anim("float", **ship):
        s.bx(X - 0.18, Y - 0.18, z - 1.75, 0.36, 0.36, 0.28, "w2", bottom=True)
        [
            s.beam((X + a, Y + b, z - 1.48), (X + a * 1.3, Y + b * 1.3, z - 1.05), 0.02, "tk")
            for a in (-0.16, 0.16)
            for b in (-0.16, 0.16)
        ]
    s.lamps.append((X, Y, z - 1.3, 14, "#ffb45c"))
    s.forest(60, s.round, seed=9, hi=2.6) if 0 else None
    for i, (n_, h) in enumerate(((42, 2), (18, 2), (26, 2.4), (48, 2.6))):
        s.forest(
            n_,
            (
                s.pine
                if i in (0, 3)
                else lambda X, Y, z, q, r: s.round(X, Y, z, q, r, p=(0.5, 0.45, 0.05))
            ),
            seed=4 + i,
            isle=i,
            hi=h,
        )
    s.forest(100, s.flower, seed=8, near=0.25, hi=5)
    s.forest(40, s.rock, seed=6, hi=4)
    s.forest(40, s.bush, seed=5, near=0.3)
    extras(s, 6, 6, 7, 3, zc=(-3, 0), far=11.3)
    s.smoke(5)
    s.done(
        "lighthouse-isles",
        [
            ("Keeper’s house",),
            ("Pond cottage", 2.2, -4.6),
            ("Lookout camp", 7.3, 2.4),
            ("Bird cliff", -4.4, 3.4),
            ("Lighthouse",),
        ],
        (-0.8, -0.4, 0.42),
        ("#ffb888", 1.5),
        ("#b0b8f0", "#c89098", 0.72),
        dict(
            top="#4a5aa8",
            middle="#f0949a",
            bottom="#ffe0b0",
            orb=orb("#fff0c8", 760, 400, 66),
            stars=40,
        ),
        lamps=0.3,
    )


def crystal():
    s = Isles(
        {
            "g1": "#2f6a78",
            "g2": "#3b7d88",
            "g3": "#285a6a",
            "ro": "#5a5088",
            "ro2": "#6b609c",
            "ro3": "#4b4276",
            "sn": "#8f7fe0",
            "sn2": "#7f6fd0",
            "u1": "#3a3468",
            "u2": "#473f7c",
            "u3": "#2f2a58",
            "wa": "#3fd8e0",
            "wf": "#8ff4f0",
            "c1": "#7fe8f8",
            "c2": "#b89cff",
            "c3": "#ff9ae0",
            "t1": "#2a7a80",
            "t2": "#38908c",
            "t3": "#5a6ac0",
            "pa": "#8276b8",
            "pa2": "#776bad",
            "st": "#8d82c4",
            "sd": "#6a78b0",
            "rf": "#b0508c",
            "ho": "#e0d4f0",
            "cl": "#6a60b0",
            "m1": "#e0559a",
            "m2": "#5f8cf0",
            "m3": "#9a68f0",
            "fl": "#7ff4e0",
            "te": "#ff8ab0",
            "rd": "#e0559a",
        },
        5,
    )
    s.glow.update(c1=0.9, c2=0.7, c3=0.8, fl=1.5, wf=0.5)
    A = isle(
        0,
        -1.5,
        8.4,
        [(0, 4.4, 4.8, 2.55, 1.5), (-5.4, 1.6, 2.4, 1.6, 1.5)],
        (-1.4, -2.6, 2.6, 1.8),
        -1.4,
        ((4.6, -3.4, 1.1), (-5.6, -4.2, 1.0), (5.0, 3.2, 1.0)),
        snow=3.6,
        seed=41,
        depth=8,
    )
    B = isle(9.3, 6.3, 2.4, (), None, None, ((0.4, 0.3, 1.0),), depth=3.4, z0=0.75, seed=42)
    C = isle(
        -9.0, 6.4, 2.7, [(-0.4, 0.6, 1.6, 1.1, 1.6)], None, None, (), depth=3.6, z0=1.2, seed=43
    )
    up = climb(A, 20, -90 - 360, 0.85, 4.2, 60, k=1.35, rmin=0.98)
    s.plan(
        [A, B, C],
        [
            (2.2, -8.2),
            (3.4, -7.4),
            (3.6, -6.0),
            (3.3, -4.8),
            (3.1, -3.6),
            (2.6, -2.2),
            (2.7, -0.8),
            (3.6, 0.2),
            (5.0, 0.4),
            (6.2, 1.2),
            (6.9, 2.4),
            (7.9, 3.7),
            (8.9, 4.9),
            (8.6, 6.0),
            (7.9, 6.7),
            (6.7, 6.5),
            (5.3, 5.3),
            (4.2, 4.4),
        ]
        + up,
        wd=(0.2, 0.17, 0.16),
        steps=0.3,
    )
    s.stairs(tread="st", riser="pa2")
    s.bridges(plank="#8a6a9a")
    s.kerb(ks=("ro2", "ro"), share=0.25)
    r = np.random.default_rng(9)
    for i in range(3, len(s.p) - 3, 7):  # small crystals light the edge towards the valley
        q = 1 if s.drop(i, 1) > s.drop(i, -1) else -1
        if s.solid[i]:
            x, y, z = s.edge(i, q, 0, 1.35)
            h = r.uniform(0.1, 0.2)
            k = "c1" if r.random() < 0.6 else "c2"
            s.cone(x, y, z - 0.06, 0.025, h, k, 5, 0.04)
            s.cone(x, y, z - 0.06 + h, 0.04, 0.07, k, 5)
    r = np.random.default_rng(3)
    X, Y = 0, 2.9
    z = s.g(X, Y)  # crystal crown
    for i in range(9):
        a = i * 0.698
        q = 0.55 + 0.1 * (i % 2)
        x, y = X + q * math.cos(a), Y + q * math.sin(a)
        h = 1.0 + 0.8 * (i % 3) / 2
        k = ("c1", "c2", "c3")[i % 3]
        zz = s.g(x, y) - 0.1
        s.cone(x, y, zz, 0.14, h, k, 5, 0.2)
        s.cone(x, y, zz + h, 0.2, 0.4, k, 5)
    s.cone(X, Y, z - 0.1, 0.26, 2.2, "c1", 6, 0.36)
    s.cone(X, Y, z + 2.1, 0.36, 0.75, "c1", 6)
    s.light(X, Y - 1.4, z + 1.2, 60, "#8ff0ff", 0)
    s.light(X, Y + 1.4, z + 1.2, 60, "#c0a8ff", 0)
    s.glows.append((X, Y, z + 1.4, 3.6, "#a0b8ff"))
    s.blocks.append((X, Y, 1.0))
    for X, Y, q, k in (
        (4.9, -3.2, 2.9, "m1"),
        (-5.6, -4.2, 2.6, "m2"),
        (9.8, 6.7, 1.9, "m3"),
        (5.0, 2.0, 1.9, "m2"),
        (-9.1, 5.8, 1.7, "m1"),
    ):  # mushroom houses
        z = s.g(X, Y)
        s.mushroom(X, Y, z, q, r, (k,), 0.55, 0.46)
        s.bx(X - 0.13, Y - 0.105 * q - 0.03, z, 0.26, 0.12, 0.5, "wd")
        [
            (
                s.bx(
                    X + a * 0.1 * q - 0.07,
                    Y + b * 0.1 * q - 0.07,
                    z + 0.6,
                    0.14,
                    0.14,
                    0.2,
                    "li",
                    c,
                )
                if 0
                else None
            )
            for a, b, c in ()
        ]
        s.blocks.append((X, Y, 0.42 * q))
        for a in (0.7, 2.4, 3.9, 5.5):
            x, y = X + 0.088 * q * math.cos(a), Y + 0.088 * q * math.sin(a)
            s.ball(x, y, z + 0.72, 0.1, "li", 0)
        s.light(X, Y - 0.35 * q, z + 0.5, 22, "#ffb870", 0.9)
        s.light(X, Y + 0.35 * q, z + 0.4 * q, 16, "#8ff0e0", 0.7)
    s.tent(-3.75, 1.75, 0.6, -0.9, fire=False)
    s.boat(-1.6, -4.2, -0.05, 0.6, "m3")
    for X, Y in ((2.7, -7.5), (3.9, -5.4), (2.1, -1.6), (5.3, -0.1), (8.2, 5.4), (4.0, 5.0)):
        s.lantern(X, Y, 0.45)
    s.forest(
        75,
        lambda X, Y, z, q, r: s.mushroom(X, Y, z, q * r.uniform(0.7, 1.7), r, ("m1", "m2", "m3")),
        seed=5,
        near=0.6,
        hi=2.2,
    )
    s.forest(60, s.pine, seed=7, hi=2.2)
    s.forest(45, s.crystal, seed=11, hi=4.5, near=0.6)
    s.forest(
        90, lambda X, Y, z, q, r: s.flower(X, Y, z, q, r, ("fl", "c3")), seed=8, near=0.25, hi=4
    )
    s.C["ff"] = "#ffe08a"
    s.glow["ff"] = 3.0
    s.emit("fireflies", low=(-8, -9, 0.6), high=(8, 7, 5), count=90)
    s.emit("spores", low=(-7, -8, 0.3), high=(7, 4, 3.5), count=90, color="#7ff4e0")
    extras(s, 3, 4, 0, 5)
    s.done(
        "crystal-isle",
        [
            ("Mushroom house",),
            ("Glow pond", 2.6, -1.4),
            ("Hanging isle", 8.7, 5.7),
            ("Moss camp", -3.0, 2.0),
            ("Crystal crown",),
        ],
        (-0.6, -0.55, 0.65),
        ("#a8b0ff", 0.72),
        ("#8088e8", "#7058a8", 0.85),
        dict(
            top="#120f38",
            bottom="#4b2f7c",
            glow="rgba(90, 210, 220, 0.24)",
            stars=190,
            orb=orb("#dfe8ff", 560, 200, 58, True),
        ),
        lamps=0.34,
    )

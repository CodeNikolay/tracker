"""The little worlds."""

from low_poly import *


def disc(s, R=8, h=1.0, top=None, k1="wd", k2="tk", z=0):
    s.cone(0, 0, z - 0.25 - h, R * 1.05, h, k1, 48, R * 1.05, o=0, cap=True)
    s.cone(0, 0, z - 0.25 - h - 0.25, R * 1.1, 0.25, k2, 48, R * 1.1, o=0, cap=True)


def camper():
    s = Low(
        {
            "g1": "#5a9a5c",
            "g2": "#6cae68",
            "g3": "#4c8a54",
            "t1": "#2f6f58",
            "t2": "#3a8064",
            "t3": "#d88a44",
            "van": "#f4ead8",
            "va2": "#3f9a98",
            "gl": "#ffd890",
            "wa": "#4a9cc0",
            "gr": "#8f8a90",
            "asp": "#6a6672",
            "u1": "#6a4c3c",
            "u2": "#7a5846",
            "u3": "#5c4234",
            "fl": "#f7c04e",
            "ham": "#e0665a",
            "cn": "#c85a3c",
            "pa": "#e8cfa0",
            "ro": "#8c8494",
            "ro2": "#a29aa8",
            "ro3": "#7a7284",
        },
        5,
    )
    s.land(
        0,
        0,
        8,
        [(-3.4, 5.2, 3.4, 1.6, 1.5), (-0.6, 6.2, 2.4, 1.4, 1.5), (-6.2, 3.4, 1.8, 1.3, 1.6)],
        (3.4, -1.6, 3.6, 2.9),
        None,
        ((-2.6, -1.4, 1.9), (-0.8, -4.2, 1.0)),
        snow=3.0,
        seed=51,
        depth=3.2,
        spikes=False,
        rough=0.07,
    )
    s.trail(
        [
            (-6.9, -3.4),
            (-5.6, -3.6),
            (-4.4, -3.9),
            (-3.0, -3.7),
            (-1.9, -3.4),
            (-1.2, -2.7),
            (-0.7, -2.0),
            (-0.5, -1.0),
            (-0.9, 0.2),
            (-1.6, 1.4),
            (-1.0, 2.4),
            (0.6, 2.8),
            (2.0, 2.6),
            (3.2, 2.5),
            (4.6, 2.4),
            (5.8, 2.6),
            (6.4, 3.2),
        ],
        draw=False,
    )
    # the van: long axis along x, door side to the camp fire (-y)
    X, Y = -3.1, -1.15
    z = s.g(X, Y) + 0.02
    yw = 0.12
    at = (X, Y)
    bx = lambda x, y, q, a, b, c, k: s.bx(X + x, Y + y, z + q, a, b, c, k, yw, at, True)
    f = lambda x, y, q: (*(np.array(rot((x, y), yw)) + at), z + q)
    L = 1.55
    Wd = 0.62
    bx(-L, -Wd, 0.26, 2 * L, 2 * Wd, 0.62, "va2")
    bx(-L, -Wd, 0.86, 2 * L - 0.0, 2 * Wd, 0.07, "wh")
    bx(-L + 0.03, -Wd + 0.03, 0.93, 2 * L - 0.22, 2 * Wd - 0.06, 0.72, "van")
    P = [(-L + 0.06, 1.65), (L - 0.28, 1.65), (L - 0.5, 1.8), (-L + 0.24, 1.8)]
    w = Wd - 0.05
    s.quad(
        f(P[0][0], -w, 1.65),
        f(P[1][0], -w, 1.65),
        f(P[2][0], -w + 0.18, 1.8),
        f(P[3][0], -w + 0.18, 1.8),
        s.m("wh"),
    )
    s.quad(
        f(P[1][0], w, 1.65),
        f(P[0][0], w, 1.65),
        f(P[3][0], w - 0.18, 1.8),
        f(P[2][0], w - 0.18, 1.8),
        s.m("wh"),
    )
    s.quad(
        f(P[3][0], -w + 0.18, 1.8),
        f(P[2][0], -w + 0.18, 1.8),
        f(P[2][0], w - 0.18, 1.8),
        f(P[3][0], w - 0.18, 1.8),
        s.m("wh"),
    )
    s.quad(
        f(P[1][0], -w, 1.65),
        f(P[1][0], w, 1.65),
        f(P[2][0], w - 0.18, 1.8),
        f(P[2][0], -w + 0.18, 1.8),
        s.m("wh"),
    )
    s.quad(
        f(P[0][0], w, 1.65),
        f(P[0][0], -w, 1.65),
        f(P[3][0], -w + 0.18, 1.8),
        f(P[3][0], w - 0.18, 1.8),
        s.m("wh"),
    )
    bx(L - 0.2, -w + 0.08, 1.02, 0.03, 2 * w - 0.16, 0.5, "li")
    bx(-L + 0.01, -w + 0.12, 1.05, 0.03, 2 * w - 0.24, 0.45, "li")
    for y in (-w - 0.025, w - 0.005):
        for x in (-1.2, -0.62, 0.62):
            bx(x - 0.2, y, 1.05, 0.42, 0.03, 0.42, "li")
            bx(x - 0.0, y - 0.004, 1.05, 0.02, 0.04, 0.42, "wh")
    bx(-0.12, -Wd - 0.03, 0.32, 0.5, 0.04, 1.24, "wh")
    bx(-0.06, -Wd - 0.05, 1.02, 0.38, 0.04, 0.44, "li")
    bx(-0.16, -Wd - 0.4, 0.05, 0.6, 0.34, 0.1, "w2")
    for x in (-0.95, 0.95):
        for y in (-Wd - 0.03, Wd - 0.09):
            c = f(x, y + 0.06, 0.26)
            q = [
                (
                    c[0] + 0.27 * math.cos(a) * math.cos(yw),
                    c[1] + 0.27 * math.cos(a) * math.sin(yw),
                    c[2] + 0.27 * math.sin(a),
                )
                for a in np.arange(0, 6.28, 0.524)
            ]
            n = np.array([-math.sin(yw), math.cos(yw), 0]) * 0.09
            for sg in (-1, 1):
                s.poly([tuple(np.array(p) + n * sg) for p in q][:: sg * -1], "dk")
                s.poly(
                    [tuple(np.array(c) + (np.array(p) - c) * 0.5 + n * sg * 1.12) for p in q][
                        :: sg * -1
                    ],
                    "wh",
                )
            for i in range(12):
                a, b = np.array(q[i]), np.array(q[(i + 1) % 12])
                s.quad(tuple(a + n), tuple(b + n), tuple(b - n), tuple(a - n), s.m("dk"))
    for y in (-0.38, 0.38):
        s.ball(*f(L + 0.02, y, 0.62), 0.1, "li", 1, 1)
        s.bx(*f(-L - 0.03, y - 0.05, 0.6), 0.04, 0.1, 0.1, "ham")
    bx(L - 0.02, -Wd, 0.3, 0.07, 2 * Wd, 0.1, "wh")
    bx(-L - 0.05, -Wd, 0.3, 0.07, 2 * Wd, 0.1, "wh")
    bx(-1.1, -0.4, 1.8, 0.9, 0.8, 0.1, "w2")
    bx(-0.95, -0.3, 1.9, 0.35, 0.5, 0.2, "ham")
    bx(-0.5, -0.25, 1.9, 0.24, 0.45, 0.26, "va2")
    for i in range(8):  # awning
        x = -1.3 + 0.33 * i
        c = s.m("ham" if i % 2 else "wh")
        s.quad(
            f(x + 0.33, -Wd, 1.62),
            f(x, -Wd, 1.62),
            f(x, -Wd - 1.15, 1.34),
            f(x + 0.33, -Wd - 1.15, 1.34),
            c,
        )
        s.quad(
            f(x, -Wd, 1.6),
            f(x + 0.33, -Wd, 1.6),
            f(x + 0.33, -Wd - 1.15, 1.32),
            f(x, -Wd - 1.15, 1.32),
            c,
        )
        s.quad(
            f(x, -Wd - 1.15, 1.22),
            f(x + 0.33, -Wd - 1.15, 1.22),
            f(x + 0.33, -Wd - 1.15, 1.34),
            f(x, -Wd - 1.15, 1.34),
            c,
        )
    for x in (-1.28, 1.3):
        s.beam(f(x, -Wd - 1.12, -0.1), f(x, -Wd - 1.12, 1.33), 0.045, "wh")
    bx(-1.15, -Wd - 0.95, 0.4, 0.7, 0.4, 0.05, "w2")
    [bx(-1.1 + a, -Wd - 0.9 + b, 0, 0.04, 0.04, 0.4, "dk") for a in (0, 0.56) for b in (0, 0.26)]
    s.ball(*f(-0.95, -Wd - 0.75, 0.52), 0.07, "cn", 0)
    s.cone(*f(-0.65, -Wd - 0.72, 0.45), 0.05, 0.1, "wh", 6, 0.05)
    bx(-1.25, -Wd - 1.0, 0.02, 2.4, 0.95, 0.015, "ham")
    [
        s.string(
            f(-1.28 + 0.32 * i, -Wd - 1.16, 1.2 - 0.08 * math.sin(i * math.pi / 8 * 1) * 2 + 0.0)
        )
        for i in range(9)
    ]
    s.light(*f(-0.1, -Wd - 0.9, 0.9), 30, size=1.0)
    s.light(*f(0, 1.3, 0.9), 16)
    s.light(*f(L + 0.8, 0, 0.6), 14)
    s.light(*f(-L - 0.7, 0, 0.9), 10)
    s.blocks += [(X + a, Y + b, 1.0) for a in (-1, 0, 1) for b in (-1, 0)]
    s.fire(-2.2, -4.5, 1.25)
    s.blocks += [(-2.4, -6.0, 1.2), (-1.6, -6.6, 1.0), (-3.4, -6.2, 0.8), (1.2, -5.6, 0.7)]
    for a in (2.6, 3.9, 5.2):
        x, y = -2.2 + 0.95 * math.cos(a), -4.5 + 0.85 * math.sin(a)
        zz = s.g(x, y)
        s.beam(
            (x - 0.3 * math.sin(a), y + 0.3 * math.cos(a), zz + 0.1),
            (x + 0.3 * math.sin(a), y - 0.3 * math.cos(a), zz + 0.1),
            0.2,
            "tk",
        )
        s.blocks.append((x, y, 0.4))
    # camper who walks from the fire to the jetty now and then
    way = smooth(
        [(-3.75, -4.25), (-3.2, -3.62), (-1.9, -3.4), (-1.2, -2.7), (-0.75, -2.0), (-0.62, -1.35)],
        6,
    )[::3]
    s.person([(X_, Y_, max(s.g(X_, Y_), 0.02)) for X_, Y_ in way], speed=0.42, rest=14)
    # jetty, canoe, hammock, bench
    for i in range(17):
        s.bx(-0.55 + i * 0.19, -1.35, 0.06, 0.17, 0.62, 0.05, "w2", bottom=True)
    for x in (0.3, 1.4, 2.5):
        for y in (-1.33, -0.8):
            s.bx(x, y, -0.6, 0.09, 0.09, 0.85, "tk")
    s.string((2.55, -1.28, 0.34))
    s.light(2.55, -1.1, 0.5, 10)
    s.boat(3.2, -1.75, -0.02, 0.3, "cn", None, 1.1)
    s.boat(5.0, 0.0, -0.02, 2.2, "wh", None, 0.8)
    s.ball(2.35, -1.1, 0.17, 0.06, "pa", 0)
    for x, y in ((0.4, 3.35), (2.0, 3.7)):
        s.pine(x, y, s.g(x, y), 1.7, s.r)
        s.blocks.append((x, y, 0.4))
    a, b = np.array([0.45, 3.3, 0.95]), np.array([1.95, 3.65, 0.95])
    for i in range(10):
        with s.anim("sway", at=a, axis=(b - a) / np.linalg.norm(b - a), degrees=7, seconds=4.6):
            t0, t1 = i / 10, (i + 1) / 10
            h = lambda t: a + (b - a) * t - np.array([0, 0, 0.42 * 4 * t * (1 - t)])
            wq = lambda t: 0.24 * min(1, 4 * t * (1 - t) * 1.3) + 0.02
            p, q = h(t0), h(t1)
            u, v = np.array([0.2, -1, 0]) * wq(t0), np.array([0.2, -1, 0]) * wq(t1)
            c = s.m("va2" if i % 2 else "fl")
            s.quad(tuple(p + u), tuple(q + v), tuple(q - v), tuple(p - u), c)
            s.quad(
                tuple(p - u - [0, 0, 0.02]),
                tuple(q - v - [0, 0, 0.02]),
                tuple(q + v - [0, 0, 0.02]),
                tuple(p + u - [0, 0, 0.02]),
                c,
            )
    s.bench(6.5, 3.6, -2.6)
    s.lantern(5.4, 3.1)
    s.lantern(-5.0, -4.5)
    s.lantern(-0.1, 0.1)
    s.lantern(-2.2, 2.0)
    for i in range(14):
        a = s.r.uniform(0, 6.28)
        x, y = 3.4 + 3.45 * math.cos(a), -1.6 + 2.75 * math.sin(a)
        x * x + y * y < 50 and not (x < 1 and -2 < y < 0) and [
            s.cone(
                x + s.r.normal(0, 0.1),
                y + s.r.normal(0, 0.1),
                -0.1,
                0.02,
                s.r.uniform(0.3, 0.6),
                "t2",
                3,
            )
            for _ in range(5)
        ]
    for i, (x, y) in enumerate(((4.4, -3.0), (4.8, -2.8), (4.2, -2.6))):
        with s.anim(
            "skate",
            at=(x, y, -0.02),
            center=(4.3, -2.5, -0.02),
            radii=(1.5, 0.62),
            seconds=64,
            phase=-0.32 * i,
        ):
            s.ball(x, y, -0.02, 0.11, "wh", 0, 0.6)
            s.ball(x + 0.1, y, 0.12, 0.05, "wh", 0)
            s.cone(x + 0.17, y, 0.11, 0.02, 0.02, "fl", 3)
    s.forest(78, s.pine, seed=7, hi=1.5)
    s.forest(26, s.bush, seed=5, near=0.3)
    s.forest(30, s.rock, seed=6, hi=3)
    s.forest(70, s.flower, seed=8, near=0.25, hi=1)
    s.core = len(s.q)
    for i in range(5):
        s.flyer(
            2 + i * 0.5,
            5 - 0.3 * abs(i - 2),
            5.0 + 0.1 * i,
            0.25,
            center=(0, 0, 5.0 + 0.12 * (i % 3)),
            radii=(6.6 + 0.3 * (i % 2), 5.6),
            seconds=44,
            phase=0.9 - 0.09 * i,
            turn=1,
        )
    s.emit("fireflies", low=(-6, -6.4, 0.3), high=(6, 5, 1.5), count=26)
    s.emit("smoke", at=(-2.2, -4.5, s.g(-2.2, -4.5) + 0.6), count=10)
    s.done(
        "camper-lake",
        None,
        (0.55, -0.75, 0.34),
        ("#ffb070", 1.7),
        ("#a0a8e8", "#c08a90", 0.7),
        dict(
            top="#3b3f7d",
            middle="#e07f7a",
            bottom="#ffd59a",
            orb=orb("#fff0c4", 900, 520, 64),
            stars=60,
        ),
        view=(-24, 27),
        lamps=0.32,
    )


def tree():
    s = Low(
        {
            "g1": "#6fb060",
            "g2": "#82c070",
            "g3": "#5f9e56",
            "t1": "#4a9a58",
            "t2": "#64b066",
            "t3": "#8cc870",
            "bk": "#7a5540",
            "bk2": "#8c6550",
            "bk3": "#6a4836",
            "rf": "#e0664a",
            "r2": "#3f8f9a",
            "ho": "#f4e4c4",
            "pa": "#ecd8a8",
            "u1": "#7a5a48",
            "u2": "#8a6a54",
            "u3": "#6a4c3c",
            "wa": "#5fc0d8",
            "fl": "#fbd050",
            "ham": "#e0665a",
            "c1": "#fdf6e4",
        },
        9,
    )
    s.land(
        0,
        0,
        7.2,
        (),
        (-3.9, 2.2, 1.7, 1.2),
        None,
        ((0, 0, 2.0),),
        depth=2.8,
        seed=61,
        spikes=False,
        rough=0.09,
    )
    r = s.r

    def limb(p, q, a, b, k="bk", n=8):
        p, q = np.array(p, float), np.array(q, float)
        d = q - p
        d /= np.linalg.norm(d)
        t = np.array([0, 0, 1.0]) if abs(d[2]) < 0.9 else np.array([1.0, 0, 0])
        u = np.cross(d, t)
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        A = [
            tuple(p + a * (u * math.cos(i * 6.2832 / n) + v * math.sin(i * 6.2832 / n)))
            for i in range(n)
        ]
        B = [
            tuple(q + b * (u * math.cos(i * 6.2832 / n) + v * math.sin(i * 6.2832 / n)))
            for i in range(n)
        ]
        for i in range(n):
            s.quad(A[i], A[(i + 1) % n], B[(i + 1) % n], B[i], s.m(("bk", "bk2", "bk3")[i % 3]))

    # trunk with roots
    pr = [(1.55, -0.2), (1.12, 0.4), (0.92, 1.2), (0.84, 3.0), (0.8, 5.0), (0.72, 7.0), (0.5, 8.4)]
    n = 14
    for (a, h), (b, h2) in zip(pr, pr[1:]):
        for i in range(n):
            f = lambda R, i, z: (
                (R * (1 + 0.1 * math.sin(i * 2.7))) * math.cos(i * 2 * math.pi / n),
                (R * (1 + 0.1 * math.sin((i % n) * 2.7))) * math.sin(i * 2 * math.pi / n),
                z,
            )
            i2 = (i + 1) % n
            s.quad(
                f(a, i, h),
                f(a, i2, h),
                f(b, i2, h2),
                f(b, i, h2),
                s.m(("bk", "bk2", "bk", "bk3")[i % 4]),
            )
    for i in range(7):
        a = i * 0.9 + 0.2
        limb(
            (1.1 * math.cos(a), 1.1 * math.sin(a), 0.35),
            (2.2 * math.cos(a + 0.15), 2.2 * math.sin(a + 0.15), -0.1),
            0.28,
            0.08,
        )
    # spiral stairs from 0 to the third platform
    turns = 2.35
    H = 6.1
    R0 = 1.52
    N = 92
    pts = []
    a0 = -1.9
    stops = {2.0: None, 4.1: None}
    for i in range(N):
        t = i / (N - 1)
        a = a0 + t * turns * 2 * math.pi
        z = 0.15 + t * H
        x, y = R0 * math.cos(a), R0 * math.sin(a)
        s.bx(x - 0.5, y - 0.12, z - 0.06, 0.95, 0.25, 0.07, "w2", a, (x, y), True)
        pts.append((x * 1.12, y * 1.12, z + 0.1))
        if i % 4 == 0:
            X, Y = 2.02 * math.cos(a), 2.02 * math.sin(a)
            s.beam((X, Y, z - 0.05), (X, Y, z + 0.52), 0.045, "wd")
        if i >= 4 and i % 4 == 0:
            b = a - 4 / (N - 1) * turns * 2 * math.pi
            s.beam(
                (2.02 * math.cos(a), 2.02 * math.sin(a), z + 0.52),
                (2.02 * math.cos(b), 2.02 * math.sin(b), z - 4 / (N - 1) * H + 0.52),
                0.05,
                "pa",
            )
        if i % 16 == 8:
            s.string((2.02 * math.cos(a), 2.02 * math.sin(a), z + 0.62))
            s.light(2.1 * math.cos(a), 2.1 * math.sin(a), z + 0.6, 8, size=0)

    def at(z):
        t = (z - 0.15) / H
        return a0 + t * turns * 2 * math.pi

    def deck(z, a, R, R1, hw):
        "platform next to the stairs, sector around angle a"
        k = 9
        A = [a - hw + 2 * hw * i / k for i in range(k + 1)]
        p = lambda q, b, h: (q * math.cos(b), q * math.sin(b), h)
        for b, c in zip(A, A[1:]):
            s.quad(p(R, b, z), p(R1, b, z), p(R1, c, z), p(R, c, z), s.m("w2"))
            s.quad(
                p(R, c, z - 0.14),
                p(R1, c, z - 0.14),
                p(R1, b, z - 0.14),
                p(R, b, z - 0.14),
                s.m("wd"),
            )
            s.quad(p(R1, b, z - 0.14), p(R1, c, z - 0.14), p(R1, c, z), p(R1, b, z), s.m("wd"))
            s.beam(p(R1 - 0.06, b, z + 0.55), p(R1 - 0.06, c, z + 0.55), 0.05, "pa")
            s.beam(p(R1 - 0.06, b, z), p(R1 - 0.06, b, z + 0.55), 0.045, "wd")
            s.string(p(R1 - 0.06, (b + c) / 2, z + 0.44)) if r.random() < 0.6 else None
        for b in (A[0], A[-1]):
            s.quad(
                *(p(R, b, z - 0.14), p(R1, b, z - 0.14), p(R1, b, z), p(R, b, z))[
                    :: 1 if b == A[0] else -1
                ],
                s.m("wd")
            )
            s.beam(p(R1 - 0.06, b, z), p(R1 - 0.06, b, z + 0.55), 0.05, "wd")
        for b in (a - hw * 0.6, a + hw * 0.6):
            limb(p(0.8, b, z - 1.5), p(R1 * 0.82, b, z - 0.1), 0.1, 0.08)

    z1, z2, z3 = 2.05, 4.15, H + 0.2
    a1, a2, a3 = at(z1), at(z2), at(H + 0.15)
    deck(z1, a1 + 0.35, 2.05, 4.3, 0.62)
    deck(z2, a2 + 0.3, 2.05, 4.4, 0.62)
    deck(z3, a3 + 0.45, 0.75, 3.7, 1.15)

    def house(a, R, z, q, roof, yaw, rnd=False, **k):
        x, y = R * math.cos(a), R * math.sin(a)
        s.gable(
            x,
            y,
            z,
            1.45 * q,
            1.2 * q,
            0.9 * q,
            "ho",
            roof,
            yaw,
            chimney=False,
            base="wd",
            glow=26,
            **k
        )

    house(a1 + 0.45, 3.3, z1, 0.95, "rf", a1 + 0.45 + math.pi / 2 + math.pi)
    house(a2 + 0.42, 3.35, z2, 0.95, "r2", a2 + 0.42 - math.pi / 2)
    # little observatory on top deck: round hut with telescope
    x, y = 2.3 * math.cos(a3 + 0.85), 2.3 * math.sin(a3 + 0.85)
    s.cone(x, y, z3, 0.62, 0.85, "ho", 10, 0.62)
    s.ball(x, y, z3 + 0.85, 0.66, "rf", 2, 0.8)
    [
        s.bx(
            x + 0.6 * math.cos(b) - 0.1,
            y + 0.6 * math.sin(b) - 0.03,
            z3 + 0.32,
            0.2,
            0.06,
            0.28,
            "li",
            b + math.pi / 2,
            (x + 0.6 * math.cos(b), y + 0.6 * math.sin(b)),
            True,
        )
        for b in np.arange(0.3, 6.2, 1.05)
    ]
    s.beam(
        (x, y, z3 + 1.2),
        (x + 0.75 * math.cos(a3 + 0.6), y + 0.75 * math.sin(a3 + 0.6), z3 + 1.75),
        0.16,
        "c1",
    )
    [
        s.light(x + 1.0 * math.cos(b), y + 1.0 * math.sin(b), z3 + 0.5, 12, size=0.6)
        for b in (0, 2.1, 4.2)
    ]
    x, y = 2.9 * math.cos(a3 - 0.25), 2.9 * math.sin(a3 - 0.25)
    s.bench(x, y, a3 - 0.25 + math.pi / 2, z3)
    # branches and crown
    crown = []
    for i in range(9):
        a = i * 0.698 + 0.3
        h = 7.2 + 0.5 * (i % 3)
        q = 2.5 + 0.5 * (i % 2)
        e = (q * math.cos(a), q * math.sin(a), h + 1.4 + 0.3 * (i % 2))
        limb((0.4 * math.cos(a), 0.4 * math.sin(a), h - 0.6), e, 0.26, 0.1)
        crown.append((*e, 1.25 + 0.2 * (i % 3)))
    crown += [
        (0, 0, 10.3, 1.75),
        (1.3, 0.6, 9.9, 1.35),
        (-1.2, -0.7, 9.8, 1.4),
        (0.3, -1.5, 9.6, 1.3),
        (-0.5, 1.5, 9.7, 1.3),
    ]
    for i in range(10):
        a = i * 0.628 + 0.1
        crown.append(
            (3.5 * math.cos(a), 3.5 * math.sin(a), 8.5 + 0.35 * (i % 2), 0.85 + 0.12 * (i % 3))
        )
    for x, y, z, q in crown:
        k = s.m(("t1", "t2", "t3")[int(r.choice(3, p=(0.4, 0.38, 0.22)))])
        for T in ICO[2]:
            s.tri(
                *[
                    (
                        x + q * p[0] * (1 + 0.12 * math.sin(p[2] * 7 + x * 3)),
                        y + q * p[1] * (1 + 0.12 * math.sin(p[0] * 6 + y * 3)),
                        z + q * 0.78 * p[2] * (1 + 0.1 * math.sin(p[1] * 8)),
                    )
                    for p in T
                ],
                k
            )
    for _ in range(18):
        x, y, z, q = crown[int(r.integers(len(crown)))]
        b = r.uniform(0, 6.28)
        X, Y = x + q * 0.7 * math.cos(b), y + q * 0.7 * math.sin(b)
        L = r.uniform(0.5, 1.1)
        zz = z - q * 0.55
        s.beam((X, Y, zz), (X, Y, zz - L), 0.02, "tk")
        s.bx(X - 0.06, Y - 0.06, zz - L - 0.17, 0.12, 0.12, 0.17, "li", bottom=True)
        s.glows.append((X, Y, zz - L - 0.08, 0.7, "#ffb45c"))
        s.lamps.append((X, Y, zz - L - 0.3, 5, "#ffb45c"))
    # swing, garden, pond
    X, Y = 3.0, -1.9
    with s.anim("sway", at=(X, Y, 7.9), axis=(1, 0, 0), degrees=3.4, seconds=5.2):
        for d in (-0.22, 0.22):
            s.beam((X + d, Y, 7.9), (X + d, Y, 0.75), 0.025, "tk")
        s.bx(X - 0.3, Y - 0.12, 0.7, 0.6, 0.24, 0.05, "w2", bottom=True)
    s.blocks.append((X, Y, 0.5))
    entry = pts[0]
    path = [
        (2.4, -6.2),
        (1.6, -5.2),
        (0.2, -4.7),
        (-1.2, -4.2),
        (-1.6, -3.2),
        (-1.1, -2.4),
        (entry[0], entry[1]),
    ]
    s.trail(path, wd=(0.24, 0.22, 0.18))
    gr = s.route[:-3]
    deckpt = lambda z, a, R: (R * math.cos(a), R * math.sin(a), z + 0.1)
    way = list(map(tuple, gr))

    def upto(z):
        for q in pts:
            if (not way or q[2] > way[-1][2] + 1e-6) and q[2] <= z + 0.12:
                way.append(q)

    upto(z1)
    way += [deckpt(z1, a1 + 0.05, 2.3), deckpt(z1, a1 + 0.1, 2.7)]
    st1 = way[-1]
    way += [deckpt(z1, a1 + 0.05, 2.25)]
    upto(z2)
    way += [deckpt(z2, a2 + 0.02, 2.3), deckpt(z2, a2 + 0.06, 2.75)]
    st2 = way[-1]
    way += [deckpt(z2, a2 + 0.05, 2.2)]
    upto(z3 + 0.1)
    way += [deckpt(z3, a3 + 0.02, 2.4), deckpt(z3, a3 - 0.1, 2.6)]
    from scipy.ndimage import gaussian_filter1d as g1

    W, _ = resample(way, 900)
    w = np.stack([g1(W[:, k], 3, mode="nearest") for k in range(3)], 1)
    w[0], w[-1] = W[0], W[-1]
    s.route = w
    s.hut(-3.6, -3.4, 0.9, yaw=0.7, roof="r2")
    s.lantern(2.2, -5.0)
    s.lantern(-0.3, -5.2)
    s.lantern(-2.2, -2.6)
    s.boat(-4.0, 2.2, -0.05, 0.8, "rf", None, 0.8)
    s.tent(4.0, 2.6, 0.85, 2.4, "fl")
    s.C.update(m1="#d8484a")
    s.forest(16, lambda X, Y, z, q, r: s.mushroom(X, Y, z, q * 0.8, r, ("m1",)), seed=5)
    s.forest(26, s.round, seed=17, margin=0.97, near=0.7)
    s.blocks.append((0, 0, 2.3))
    s.forest(30, s.bush, seed=5, near=0.3)
    s.forest(130, s.flower, seed=8, near=0.22)
    s.forest(20, s.rock, seed=6)
    s.core = len(s.q)
    [
        s.bird(*p)
        for p in (
            (4.6, 1, 8.6, 0.28, 0.5),
            (5.2, 1.6, 9.1, 0.24, 0.7),
            (-5, -1, 7.4, 0.28, 2.2),
            (-4.6, 3, 9.8, 0.22, 1),
        )
    ]
    s.smoke(1)
    s.emit("leaves", low=(-5.5, -5.5, 0.2), high=(5.5, 5.5, 8.5), count=34, color="#a4d27c")
    s.emit("fireflies", low=(-6, -6, 0.4), high=(6, 6, 3), count=22)
    s.done(
        "treehouse",
        [
            ("Garden gate",),
            ("Red treehouse", *st1),
            ("Blue treehouse", *st2),
            ("Hidden deck", *pts[78]),
            ("Star deck",),
        ],
        (-0.7, -0.6, 0.55),
        ("#ffe2b0", 1.6),
        ("#c8e0f0", "#b8b890", 0.8),
        dict(top="#7cc0d8", bottom="#fff0c8", clouds=True, orb=orb("#fff8dc", 560, 180, 54)),
        view=(12, 20),
        lamps=0.28,
    )


def library():
    s = Low(
        dict(
            fl1="#a8744e",
            fl2="#b98258",
            fl3="#9a6844",
            wl="#3f6668",
            wl2="#4a7678",
            cr="#f3e6cc",
            bs="#7a4e36",
            b1="#c85a44",
            b2="#e0a04a",
            b3="#4f8a8c",
            b4="#f0dcb8",
            b5="#6a5a8c",
            b6="#8aa860",
            rug="#c8553f",
            ru2="#f0c890",
            ru3="#3f6668",
            ar="#d98a3c",
            a2="#c47630",
            cat="#e88f3c",
            c2="#fbe8cc",
            lf="#4f9a5c",
            l2="#68b070",
            pot="#d0704c",
            sky="#26335f",
            brk="#a85a48",
            br2="#bd6a54",
            gd="#f0c050",
            cu="#e8a898",
            sn="#eef2fc",
        ),
        5,
    )
    s.glow.update(sky=0.55, sn=0.12)
    r = s.r
    A, B = 5.0, 4.0
    H = 4.3
    KD = {("x", -1): 3, ("x", 1): 4, ("y", -1): 5, ("y", 1): 6}
    LF, RT, FR, BA = 3, 4, 5, 6
    s.bx(-A - 0.35, -B - 0.35, -0.55, 2 * A + 0.7, 2 * B + 0.7, 0.5, "bs", bottom=True)
    s.bx(-A - 0.2, -B - 0.2, -0.9, 2 * A + 0.4, 2 * B + 0.4, 0.4, "tk", bottom=True)
    for i in range(16):
        y = -B + i * 0.5
        x = -A
        j = 0
        while x < A:
            L = min(A - x, (1.6 if (i % 2 or j) else 0.8))
            s.bx(
                x + 0.008,
                y + 0.008,
                -0.06,
                L - 0.016,
                0.484,
                0.06,
                ("fl1", "fl2", "fl3")[int(r.integers(3))],
            )
            x += L
            j += 1

    def wall(ax, sg, holes=()):
        "inner side of a wall as panels, seen only from inside; holes (u0,u1,z0,z1)"
        CUT = KD[ax, sg]
        cw = s.m("wl", CUT)
        cr = s.m("cr", CUT)
        w2 = s.m("wl2", CUT)
        U_ = A if ax == "y" else B
        P = (
            (lambda u, z, d=0: (u, sg * (B - d), z))
            if ax == "y"
            else (lambda u, z, d=0: (sg * (A - d), u, z))
        )
        us = sorted({-U_, U_, *[h[i] for h in holes for i in (0, 1)], *np.arange(-U_, U_, 1.0)})
        zs = sorted({0, 1.15, H, *[h[i] for h in holes for i in (2, 3)], 2.2, 3.2})

        def q(u0, u1, z0, z1, k, d=0):
            v = [P(u0, z0, d), P(u1, z0, d), P(u1, z1, d), P(u0, z1, d)]
            nn = np.cross(np.subtract(v[1], v[0]), np.subtract(v[2], v[0]))
            inn = np.array([0, -sg, 0]) if ax == "y" else np.array([-sg, 0, 0])
            s.quad(*(v if nn @ inn > 0 else v[::-1]), k)

        for u0, u1 in zip(us, us[1:]):
            for z0, z1 in zip(zs, zs[1:]):
                m = ((u0 + u1) / 2, (z0 + z1) / 2)
                if any(h[0] < m[0] < h[1] and h[2] < m[1] < h[3] for h in holes):
                    continue
                q(u0, u1, z0, z1, cr if z1 <= 1.16 else (w2 if int((u0 + 20)) % 2 else cw))
        q(-U_, U_, 1.12, 1.22, s.m("bs", CUT), 0.05)
        q(-U_, U_, 0, 0.16, s.m("bs", CUT), 0.05)
        q(-U_, U_, H - 0.14, H, s.m("bs", CUT), 0.05)
        return P, q

    s.CU = []
    win = [(-1.5, 1.5, 1.0, 3.4)]
    Pb, qb = wall("y", 1, win)
    wall("y", -1, [(2.6, 3.8, 0, 2.5)])
    wr = [(-0.2, 1.6, 1.4, 3.3)]
    wall("x", 1, wr)
    wall("x", -1)

    # window with night sky, moon and snowy roofs
    def window(ax, sg, h):
        CUT = KD[ax, sg]
        u0, u1, z0, z1 = h
        U_ = B if ax == "y" else A
        P = (
            (lambda u, z, d: (u, sg * (U_ + d), z))
            if ax == "y"
            else (lambda u, z, d: (sg * (U_ + d), u, z))
        )

        def q(a, b, c, e, k, d):
            v = [P(a, c, d), P(b, c, d), P(b, e, d), P(a, e, d)]
            nn = np.cross(np.subtract(v[1], v[0]), np.subtract(v[2], v[0]))
            inn = np.array([0, -sg, 0]) if ax == "y" else np.array([-sg, 0, 0])
            s.quad(*(v if nn @ inn > 0 else v[::-1]), s.m(k, CUT))

        q(u0, u1, z0, z1, "sky", 0.3)
        for _ in range(12):
            a, b = r.uniform(u0 + 0.1, u1 - 0.1), r.uniform(z0 + (z1 - z0) * 0.45, z1 - 0.1)
            q(a, a + 0.03, b, b + 0.03, "li", 0.28)
        n = 6
        for i in range(n):
            a = u0 + (u1 - u0) * i / n
            w = (u1 - u0) / n
            hh = z0 + 0.25 + 0.35 * ((i * 5) % 3) / 2
            q(a, a + w, z0, hh, "ru3", 0.27)
            q(a, a + w, hh, hh + 0.07, "sn", 0.265)
            q(a + w * 0.3, a + w * 0.55, z0 + 0.12, z0 + 0.28, "li", 0.26)
        for a in np.linspace(u0, u1, 4 if u1 - u0 > 2 else 3):
            q(a - 0.035, a + 0.035, z0, z1, "cr", 0.02)
        for b in (z0, (z0 + z1) / 2 + 0.25, z1):
            q(u0 - 0.04, u1 + 0.04, b - 0.04, b + 0.04, "cr", 0.015)
        for a, b in ((u0 - 0.42, u0 - 0.02), (u1 + 0.02, u1 + 0.42)):
            for i in range(4):
                q(
                    a + (b - a) * i / 4,
                    a + (b - a) * (i + 1) / 4,
                    z0 - 0.35,
                    z1 + 0.18,
                    "cu" if i % 2 else "rug",
                    -0.06 - 0.03 * (i % 2),
                )
        q(u0 - 0.6, u1 + 0.6, z1 + 0.16, z1 + 0.24, "gd", -0.12)

    window("y", 1, win[0])
    window("x", 1, wr[0])
    q = lambda *a: qb(*a)
    # door in the front wall
    x0 = 2.6
    s.quad(
        (3.95, -B - 0.02, -0.1),
        (2.45, -B - 0.02, -0.1),
        (2.45, -B - 0.02, 2.65),
        (3.95, -B - 0.02, 2.65),
        s.m("bs", FR),
    )
    [
        s.quad((b, -B, c), (a, -B, c), (a, -B, d), (b, -B, d), s.m("fl2", FR))
        for a, b, c, d in ((2.72, 3.68, 0.15, 1.1), (2.72, 3.68, 1.25, 2.35))
    ]
    s.ball(2.78, -B + 0.05, 1.15, 0.06, s.m("gd", FR), 1)
    BK = ["b1", "b2", "b3", "b4", "b5", "b6"]

    def shelf(x, y, w, h, yaw, cut, rows=None, dp=0.42):
        "bookcase, front faces -y before turning; cut: back stays open to view from behind"
        f = lambda X, Y, Z: (*(np.array(rot((X, Y), yaw)) + (x, y)), Z)
        K = cut or MATTE
        bsh = s.m("bs", K)
        rows = rows or int(h / 0.52)

        def b(X0, Y0, Z0, X1, Y1, Z1, k, sides=True):
            k = s.m(k, K)
            c = [f(X, Y, Z) for Z in (Z0, Z1) for X, Y in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1))]
            for q_ in ((0, 1, 5, 4), (4, 5, 6, 7)) + (
                ((1, 2, 6, 5), (3, 0, 4, 7)) if sides else ()
            ):
                s.quad(*[c[i] for i in q_], k)
            if not cut:
                s.quad(*[c[i] for i in (2, 3, 7, 6)], k)

        g = (h - 0.14) / rows
        s.quad(
            f(-w / 2, -0.04, 0), f(w / 2, -0.04, 0), f(w / 2, -0.04, h), f(-w / 2, -0.04, h), bsh
        )
        if not cut:
            s.quad(
                f(w / 2, -0.02, 0),
                f(-w / 2, -0.02, 0),
                f(-w / 2, -0.02, h),
                f(w / 2, -0.02, h),
                bsh,
            )
        for i in (-w / 2, w / 2 - 0.07):
            b(i, -dp, 0, i + 0.07, 0, h, "bs")
        for i in range(rows + 1):
            zz = i * g + 0.02
            b(-w / 2, -dp, zz, w / 2, 0, zz + 0.07, "bs", False)
        for i in range(rows):
            X = -w / 2 + 0.1
            zz = i * g + 0.09
            while X < w / 2 - 0.17:
                if r.random() < 0.1:
                    X += 0.12
                    continue
                if r.random() < 0.06 and X < w / 2 - 0.45:
                    c = f(X + 0.14, -dp * 0.55, zz)
                    s.ball(
                        *c[:2],
                        c[2] + 0.13,
                        0.12,
                        s.m(("gd", "pot", "cr")[int(r.integers(3))], K),
                        1
                    )
                    X += 0.32
                    continue
                ww = r.uniform(0.055, 0.1)
                hh = g * r.uniform(0.55, 0.8)
                b(
                    X,
                    -dp + 0.08 + r.uniform(0, 0.06),
                    zz,
                    X + ww,
                    -0.08,
                    zz + hh,
                    BK[int(r.integers(6))],
                )
                X += ww + 0.008

    shelf(-3.45, B, 2.7, 3.75, 0, BA)
    shelf(3.4, B, 2.9, 3.75, 0, BA)
    shelf(-A, -2.3, 2.6, 3.75, math.pi / 2, LF)
    # ladder at the shelf
    for d in (-0.22, 0.22):
        s.beam((-3.0 + d, B - 1.05, 0), (-3.0 + d, B - 0.5, 3.3), 0.06, s.m("gd", BA))
    for i in range(9):
        t = (i + 0.6) / 9.4
        s.beam(
            (-3.22, B - 1.05 + 0.55 * t, 3.3 * t),
            (-2.78, B - 1.05 + 0.55 * t, 3.3 * t),
            0.045,
            s.m("gd", BA),
        )
    # fireplace on the left wall
    X, Y = -A, 1.3
    K = lambda k: s.m(k, LF)

    def cb(x0, y0, z0, x1, y1, z1, k, front=True):
        k = K(k)
        s.quad((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), k)
        s.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), k)
        s.quad((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1), k)
        s.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), k)

    for i in range(7):
        z0 = i * 0.24
        for a, b in ((-1.15, -0.55), (0.55, 1.15)):
            [
                cb(
                    X,
                    Y + a + j * 0.3 + 0.006,
                    z0 + 0.006,
                    X + 0.72,
                    Y + a + (j + 1) * 0.3 - 0.006,
                    z0 + 0.234,
                    ("brk", "br2")[int(r.integers(2))],
                )
                for j in range(2)
            ]
    cb(X, Y - 0.55, 1.25, X + 0.7, Y + 0.55, 1.68, "brk")
    cb(X, Y - 1.3, 1.68, X + 0.85, Y + 1.3, 1.82, "bs")
    cb(X, Y - 0.7, 1.82, X + 0.5, Y + 0.7, H, "br2")
    s.quad(
        (X + 0.05, Y - 0.55, 0),
        (X + 0.05, Y + 0.55, 0),
        (X + 0.05, Y + 0.55, 1.25),
        (X + 0.05, Y - 0.55, 1.25),
        K("tk"),
    )
    cb(X, Y - 1.2, 0, X + 1.15, Y + 1.2, 0.06, "st")
    for i in (-0.2, 0, 0.2):
        s.beam(
            (X + 0.32 + abs(i), Y - 0.34, 0.16 + 0.05 * (i == 0)),
            (X + 0.32 + abs(i), Y + 0.34, 0.16 + 0.05 * (i == 0)),
            0.12,
            K("tk"),
        )
    s.glow.update({"#ff8a2e": 2.6, "#ffd35c": 3.2})
    for i, (a, h, c) in enumerate(
        (
            (-0.2, 0.45, "#ff8a2e"),
            (0.05, 0.75, "#ff8a2e"),
            (0.22, 0.42, "#ff8a2e"),
            (0.02, 0.45, "#ffd35c"),
            (-0.15, 0.28, "#ffd35c"),
        )
    ):
        with s.anim("flame", at=(X + 0.36, Y + a, 0.18), phase=i * 1.7):
            s.cone(X + 0.36 + 0.02 * (i > 2), Y + a, 0.18, 0.13, h, K(c), 6)
    s.light(X + 1.15, Y, 0.6, 120, "#ff9040", 2.6)
    s.burn((X + 1.15, Y, 0.6), 4.6, False)
    s.emit("sparks", at=(X + 0.42, Y, 0.5), spread=0.2, count=12)
    for a, k in ((-1.0, "gd"), (-0.7, "cr"), (0.95, "b3")):
        s.cone(X + 0.4, Y + a, 1.82, 0.08, 0.3 if k != "cr" else 0.22, K(k), 8, 0.05)
    s.quad(
        (X + 0.52, Y - 0.5, 2.3),
        (X + 0.52, Y + 0.5, 2.3),
        (X + 0.52, Y + 0.5, 3.3),
        (X + 0.52, Y - 0.5, 3.3),
        K("gd"),
    )
    s.quad(
        (X + 0.535, Y - 0.42, 2.38),
        (X + 0.535, Y + 0.42, 2.38),
        (X + 0.535, Y + 0.42, 3.22),
        (X + 0.535, Y - 0.42, 3.22),
        K("b3"),
    )
    s.tri(
        (X + 0.545, Y - 0.36, 2.45), (X + 0.545, Y + 0.3, 2.45), (X + 0.545, Y - 0.05, 3.0), K("b4")
    )

    # rug
    def ell(cx, cy, a, b, z, k):
        s.poly(
            [
                (cx + a * math.cos(t), cy + b * math.sin(t), z)
                for t in np.arange(0, 2 * math.pi - 0.01, math.pi / 20)
            ],
            k,
        )

    ell(-1.9, 0.7, 2.1, 1.65, 0.012, "rug")
    ell(-1.9, 0.7, 1.8, 1.38, 0.02, "ru2")
    ell(-1.9, 0.7, 1.55, 1.16, 0.028, "rug")
    ell(-1.9, 0.7, 0.8, 0.6, 0.036, "ru3")

    def chair(x, y, yaw, k1, k2):
        c = (x, y)
        b = lambda a, b_, z, l, w, h, k: s.bx(x + a, y + b_, z, l, w, h, k, yaw, c, True)
        b(-0.55, -0.5, 0.14, 1.1, 1.0, 0.3, k1)
        b(-0.42, -0.5, 0.44, 0.84, 0.8, 0.16, k2)
        b(-0.55, 0.3, 0.44, 1.1, 0.24, 0.95, k1)
        b(-0.66, -0.5, 0.14, 0.22, 1.04, 0.66, k1)
        b(0.44, -0.5, 0.14, 0.22, 1.04, 0.66, k1)
        b(-0.36, 0.16, 0.6, 0.72, 0.16, 0.5, "cr")
        [b(i, j, 0, 0.09, 0.09, 0.14, "tk") for i in (-0.5, 0.42) for j in (-0.42, 0.4)]

    chair(-2.3, 2.1, 0.35, "ar", "a2")
    chair(-1.7, -1.0, 2.75, "b3", "ru3")
    s.cone(-0.7, 0.95, 0, 0.06, 0.5, "bs", 8, 0.05)
    s.cone(-0.7, 0.95, 0.5, 0.42, 0.06, "fl2", 16, 0.42, cap=True)
    s.cone(-0.6, 1.0, 0.56, 0.07, 0.12, "wh", 8, 0.08)
    s.emit("steam", at=(-0.6, 1.0, 0.7), count=9)
    s.bx(-0.98, 0.75, 0.56, 0.3, 0.22, 0.05, "b1", 0.3)
    s.bx(-0.96, 0.77, 0.61, 0.27, 0.2, 0.045, "b2", 0.1)
    # floor lamp
    s.cone(-3.35, 2.75, 0, 0.2, 0.05, "gd", 12, 0.2)
    s.beam((-3.35, 2.75, 0), (-3.35, 2.75, 1.95), 0.045, "gd")
    s.cone(-3.35, 2.75, 1.8, 0.36, 0.42, "li", 14, 0.2)
    s.light(-3.2, 2.5, 1.65, 45, size=1.9)
    # window seat with cushions and the cat
    s.bx(-1.55, B - 0.75, 0, 3.1, 0.75, 0.62, "bs")
    s.bx(-1.5, B - 0.72, 0.62, 3.0, 0.7, 0.16, "cu")
    [
        s.bx(a, B - 0.32, 0.78, 0.5, 0.2, 0.44, k, q_, (a + 0.25, B - 0.2))
        for a, k, q_ in ((-1.45, "ar", 0.1), (-0.95, "b3", -0.12), (0.95, "b1", 0.08))
    ]
    cx, cy, cz = 0.35, B - 0.42, 0.78
    with s.anim("breathe", at=(cx, cy, cz), amount=0.055, seconds=3.8):
        s.ball(cx, cy, cz + 0.15, 0.27, "cat", 2, 0.62)
    with s.anim("look", at=(cx - 0.14, cy - 0.05, cz + 0.12), degrees=38, lift=0.09, every=17):
        hx, hy = cx - 0.26, cy - 0.1
        s.ball(hx, hy, cz + 0.2, 0.145, "cat", 2, 0.9)
        s.ball(cx - 0.33, cy - 0.19, cz + 0.16, 0.06, "c2", 1)
        s.cone(cx - 0.36, cy - 0.235, cz + 0.17, 0.016, 0.02, "cu", 4)
        [
            s.cone(cx - 0.26 + a, cy - 0.08 + b, cz + 0.29, 0.05, 0.11, "cat", 4)
            for a, b in ((-0.07, -0.06), (0.06, 0.04))
        ]
        [
            s.ball(hx - 0.075 + a, hy - 0.115 + b, cz + 0.235, 0.02, "tk", 0)
            for a, b in ((-0.045, 0.035), (0.05, -0.02))
        ]
    with s.anim(
        "sway",
        at=(cx + 0.22, cy - 0.02, cz + 0.06),
        axis=(0, 0, 1),
        degrees=17,
        seconds=4.4,
        phase=1.1,
    ):
        [
            s.beam(
                (cx + 0.24 * math.cos(t), cy - 0.24 * math.sin(t) * 0.9, cz + 0.06),
                (cx + 0.24 * math.cos(t + 0.35), cy - 0.24 * math.sin(t + 0.35) * 0.9, cz + 0.06),
                0.085,
                "cat",
            )
            for t in np.arange(-0.3, 1.7, 0.35)
        ]
        s.ball(cx + 0.24 * math.cos(2.0), cy - 0.22 * math.sin(2.0), cz + 0.06, 0.06, "c2", 1)
    # desk by the right window
    s.bx(A - 1.15, -0.55, 0.98, 1.05, 2.4, 0.08, "fl2", bottom=True)
    [s.bx(A - 1.1 + i, -0.5 + j, 0, 0.09, 0.09, 0.98, "bs") for i in (0, 0.86) for j in (0, 2.2)]
    s.bx(A - 1.05, 1.1, 0.35, 0.9, 0.7, 0.6, "bs")
    s.bx(A - 1.07, 1.15, 0.7, 0.03, 0.6, 0.2, "fl1")
    s.bx(A - 0.75, 0.2, 1.06, 0.45, 0.62, 0.015, "cr", 0.1)
    s.bx(A - 0.72, -0.35, 1.06, 0.32, 0.24, 0.06, "b5")
    s.bx(A - 0.7, -0.33, 1.12, 0.3, 0.22, 0.05, "b2", 0.15)
    s.cone(A - 0.35, 1.45, 1.06, 0.13, 0.03, "gd", 10, 0.13)
    s.beam((A - 0.35, 1.45, 1.06), (A - 0.5, 1.35, 1.55), 0.04, "gd")
    s.cone(A - 0.55, 1.3, 1.42, 0.2, 0.2, "b3", 10, 0.07)
    s.ball(A - 0.55, 1.3, 1.42, 0.08, "li", 0)
    s.light(A - 0.9, 1.05, 1.35, 30, size=1.2)
    s.cone(A - 0.85, 1.0, 1.06, 0.06, 0.13, "pot", 8, 0.06)
    s.bx(A - 1.95, 0.15, 0.52, 0.55, 0.6, 0.07, "ar")
    s.bx(A - 1.98, 0.12, 0.52, 0.07, 0.66, 0.8, "bs", bottom=True)
    [s.bx(A - 1.95 + i, 0.15 + j, 0, 0.06, 0.06, 0.52, "bs") for i in (0, 0.47) for j in (0, 0.52)]
    with s.anim("turn", at=(3.35, -1.85, 0.62), axis=(0.2, 0, 1), seconds=48):
        s.ball(3.35, -1.85, 0.62, 0.4, "b3", 3)
        [
            s.ball(
                3.35 + 0.37 * math.cos(a) * math.cos(e),
                -1.85 + 0.37 * math.sin(a) * math.cos(e),
                0.62 + 0.37 * math.sin(e),
                0.12,
                "b6",
                1,
                0.7,
            )
            for a, e in ((0, 0.3), (1.2, -0.2), (2.4, 0.5), (3.8, 0.1), (5.1, -0.4))
        ]
        s.cone(3.35, -1.85, 0, 0.3, 0.22, "gd", 10, 0.08)

    def plant(x, y, q, z=0):
        s.cone(x, y, z, 0.18 * q, 0.32 * q, "pot", 10, 0.24 * q)
        for i in range(11):
            a = i * 2.4
            h = (0.5 + 0.09 * i) * q
            R = 0.42 * q * (1 - 0.03 * i)
            p = np.array([x, y, z + 0.3 * q])
            e = np.array([x + R * math.cos(a), y + R * math.sin(a), z + h])
            m = (p + e) / 2 + [0, 0, 0.18 * q]
            n = np.array([-math.sin(a), math.cos(a), 0]) * 0.11 * q
            k = s.m(("lf", "l2")[i % 2])
            D = np.array([0, 0, 0.012])
            T = lambda a, b_, c: s.tri(tuple(a), tuple(b_), tuple(c), k)
            T(p, m - n, m + n)
            T(m - n, e, m + n)
            T(p - D, m + n - D, m - n - D)
            T(m - n - D, m + n - D, e - D)

    plant(4.4, -3.3, 1.6)
    plant(-4.4, -3.75 + 0.4, 0.0001) if 0 else None
    plant(4.45, 2.9, 1.2)
    plant(-1.9, 3.6, 0.9)
    plant(A - 0.45, -0.3 + 2.0, 0.55, 1.06)
    # low shelf in the front, stacks of books
    shelf(-0.4, -3.75, 2.6, 1.1, math.pi, False, 2)
    s.cone(-1.2, -3.55, 1.1, 0.1, 0.2, "pot", 8, 0.13)
    s.ball(-1.2, -3.55, 1.42, 0.2, "lf", 1)
    s.bx(0.1, -3.7, 1.1, 0.4, 0.28, 0.07, "b1", 0.1)
    s.bx(0.12, -3.68, 1.17, 0.36, 0.26, 0.06, "b2", -0.1)
    for x, y in ((-2.75, -2.9), (1.35, 2.35), (0.2, -1.5)):
        [
            s.bx(
                x - 0.2,
                y - 0.14,
                i * 0.075,
                0.4,
                0.28,
                0.07,
                BK[int(r.integers(6))],
                r.uniform(-0.4, 0.4),
                (x, y),
            )
            for i in range(int(r.integers(4, 8)))
        ]
    # string of lights along the top
    for i in range(27):
        t = i / 26
        x = -4.9 + 9.8 * t
        zz = 3.98 - 0.16 * abs(math.sin(t * math.pi * 5))
        s.ball(x, B - 0.5, zz, 0.05, s.m("li", BA), 0)
        i % 3 == 0 and s.glows.append((x, B - 0.55, zz, 0.5, "#ffb45c"))
    for y in np.linspace(-3.8, 3.8, 11):
        s.ball(A - 0.12, y, 3.98 - 0.1 * (int(y * 2) % 2), 0.05, s.m("li", RT), 0)
    s.light(0, -1.2, 3.2, 110, "#ffca8a", 0)
    s.light(2.4, 1.4, 3.2, 80, "#ffca8a", 0)
    s.light(-3, -2.4, 3.2, 60, "#ffca8a", 0)
    0 and smooth(
        [
            (3.2, -3.4),
            (3.0, -2.6),
            (2.0, -2.2),
            (0.6, -2.6),
            (-1.2, -2.7),
            (-2.8, -2.3),
            (-3.8, -2.2),
            (-3.6, -1.2),
            (-3.0, -0.1),
            (-3.2, 1.1),
            (-2.2, 0.6),
            (-1.0, -0.0),
            (0.3, 0.2),
            (1.6, 0.7),
            (2.55, 0.5),
            (2.6, 1.4),
            (1.8, 2.2),
            (1.0, 2.7),
            (0.35, 3.0),
        ],
        12,
    )
    s.emit("dust", low=(-4.4, -3.4, 0.5), high=(4.4, 3.2, 3.6), count=60)
    s.done(
        "reading-room",
        None,
        (0.35, -0.5, 0.9),
        ("#a8b8f0", 0.45),
        ("#c8b8c8", "#8a7078", 0.75),
        dict(top="#171d3e", bottom="#3c3560", glow="rgba(255, 170, 90, 0.2)", stars=120),
        view=(31, 33),
        lamps=0.32,
        rays=192,
    )


def globe():
    s = Low(
        {
            "g1": "#eef3fd",
            "g2": "#dfe8f8",
            "g3": "#f8fbff",
            "sd": "#c8daf0",
            "ro": "#7f8cb4",
            "ro2": "#96a4c8",
            "ro3": "#6c78a0",
            "t1": "#2c6a60",
            "t2": "#3a7c6e",
            "t3": "#4a8c7c",
            "wa": "#8fd4ee",
            "rf": "#c8483c",
            "bl": "#4a78a8",
            "ho": "#f2dcb8",
            "pa": "#d8b890",
            "bs": "#7a4a34",
            "b2": "#8c583e",
            "gd": "#e8b850",
            "ham": "#d84a44",
            "u1": "#6c78a0",
            "u2": "#7f8cb4",
            "u3": "#5c6890",
        },
        5,
    )
    R = 6.2
    zc = 2.6  # glass sphere
    s.land(
        0,
        0,
        5.35,
        [(1.4, 2.6, 2.5, 1.4, 1.5), (-1.3, 3.3, 1.9, 1.1, 1.5)],
        (1.9, -1.5, 1.5, 1.1),
        None,
        ((-1.9, -1.9, 1.0), (-2.4, 1.0, 0.9), (2.7, 0.9, 0.8)),
        snow=1.9,
        seed=71,
        depth=1.6,
        rough=0.06,
        spikes=False,
    )
    pr = [
        (5.5, -0.35),
        (5.9, -0.6),
        (6.0, -1.0),
        (5.5, -1.25),
        (5.7, -2.3),
        (6.5, -2.6),
        (6.7, -3.1),
    ]
    n = 56
    for (a, h), (b, h2) in zip(pr, pr[1:]):
        for i in range(n):
            f = lambda q, i, z: (
                q * math.cos(i * 2 * math.pi / n),
                q * math.sin(i * 2 * math.pi / n),
                z,
            )
            s.quad(
                f(a, i + 1, h),
                f(a, i, h),
                f(b, i, h2),
                f(b, i + 1, h2),
                s.m("gd" if h in (-0.6, -2.3) else ("bs", "b2")[i % 2] if h != -1.0 else "gd"),
            )
    s.poly(
        [
            (5.52 * math.cos(i * 2 * math.pi / n), 5.52 * math.sin(i * 2 * math.pi / n), -0.34)
            for i in range(n)
        ],
        "g1",
    )
    s.poly(
        [
            (6.7 * math.cos(-i * 2 * math.pi / n), 6.7 * math.sin(-i * 2 * math.pi / n), -3.1)
            for i in range(n)
        ],
        "bs",
    )
    for i in range(14):
        a = i * 2 * math.pi / 14
        s.ball(5.66 * math.cos(a), 5.66 * math.sin(a), -1.75, 0.2, "gd", 1)
    s.trail(
        [
            (-0.2, -4.4),
            (-0.7, -3.6),
            (-0.9, -2.8),
            (-0.4, -2.0),
            (-0.4, -1.0),
            (-1.0, -0.2),
            (-1.6, 0.1),
            (-2.6, 0.0),
            (-3.4, 0.5),
            (-3.4, 1.5),
            (-2.6, 2.0),
            (-1.4, 1.7),
            (-0.2, 1.3),
            (0.8, 0.9),
            (1.8, 0.4),
            (2.9, 0.1),
            (3.7, 0.7),
            (3.6, 1.6),
            (2.9, 1.9),
            (2.4, 2.1),
            (1.9, 2.3),
            (1.5, 2.55),
        ],
        draw=False,
    )
    s.hut(-2.1, -1.95, 1.05, snow="g3")
    s.hut(-2.35, 0.95, 0.95, yaw=0.25, snow="g3", roof="bl")
    s.hut(2.85, 1.0, 0.85, yaw=-0.2, snow="g3")
    s.hut(-3.7, -0.9, 0.75, yaw=0.8, snow="g3", roof="bl")
    # chapel on the hill
    X, Y = 1.4, 2.75
    z = s.g(X, Y)
    s.gable(
        X + 0.3,
        Y + 0.15,
        z - 0.1,
        0.9,
        0.6,
        0.55,
        "wh",
        "rf",
        0,
        snow="g3",
        chimney=False,
        door=False,
        glow=10,
    )
    s.bx(X - 0.45, Y - 0.05, z - 0.3, 0.4, 0.4, 1.35, "wh")
    s.cone(X - 0.25, Y + 0.15, z + 1.05, 0.34, 0.75, "rf", 4, o=0.785)
    s.ball(X - 0.25, Y + 0.15, z + 1.85, 0.05, "gd", 0)
    s.bx(X - 0.36, Y - 0.065, z + 0.62, 0.2, 0.02, 0.26, "li")
    s.bx(X - 0.465, Y + 0.05, z + 0.62, 0.02, 0.2, 0.26, "li")
    # christmas tree on the square
    X, Y = 0.35, -0.3
    z = s.g(X, Y)
    s.cone(X, Y, z - 0.1, 0.1, 0.4, "tk", 6, 0.1)
    for j in range(5):
        s.cone(X, Y, z + 0.25 + j * 0.42, 0.85 - 0.15 * j, 0.75, "t1", 10)
    for i in range(40):
        t = i / 40
        a = i * 2.4
        h = 0.3 + 2.1 * t
        q = 0.83 * (1 - t) * 0.93 + 0.05
        s.ball(
            X + q * math.cos(a),
            Y + q * math.sin(a),
            z + h,
            0.05,
            ("li", "ham", "li", "gd")[i % 4],
            0,
        )
        i % 4 == 0 and (
            s.glows.append((X + q * math.cos(a), Y + q * math.sin(a), z + h, 0.4, "#ffb45c")),
            s.flick.update({rk((X + q * math.cos(a), Y + q * math.sin(a), z + h)): "twinkle"}),
        )
    s.glow["star"] = 3.0
    s.C["star"] = "#ffd868"
    s.ball(X, Y, z + 2.75, 0.14, "star", 0)
    s.light(X, Y - 1.1, z + 0.7, 26)
    s.light(X + 0.9, Y + 0.6, z + 0.7, 14, size=0)
    s.light(X, Y, z + 2.9, 14, size=1.3)
    s.blocks.append((X, Y, 0.9))
    s.lamps = [(a, b, c, d * 0.45, e) for a, b, c, d, e in s.lamps]
    # skaters, snowman, sledge, lanterns
    for i, (x, y, c) in enumerate(
        ((1.6, -1.6, "rd"), (2.4, -1.2, "yl"), (2.2, -2.0, "bl"), (1.3, -1.3, "te"))
    ):
        s.skater(
            x,
            y,
            c,
            (1.9 + 0.12 * (i - 1), -1.5 + 0.12 * (i % 2)),
            (1.05 - 0.12 * i, 0.72 - 0.09 * i),
            15 + 3.5 * i,
            i * 1.9,
        )
    X, Y = -0.1, -3.2 + 0.0
    X = 0.6
    z = s.g(X, Y)
    [s.ball(X, Y, z + a, b, "g3", 2) for a, b in ((0.2, 0.27), (0.57, 0.19), (0.85, 0.13))]
    s.cone(X, Y, z + 0.95, 0.15, 0.03, "dk", 8, 0.14)
    s.cone(X, Y, z + 0.96, 0.09, 0.17, "dk", 8, 0.09)
    s.beam((X, Y - 0.12, z + 0.86), (X - 0.03, Y - 0.3, z + 0.84), 0.04, "te")
    s.cone(X, Y, z + 0.72, 0.16, 0.06, "ham", 8, 0.15)
    s.blocks.append((X, Y, 0.45))
    for x, y in (
        (-1.2, -3.5),
        (-0.9, -1.4),
        (-1.8, -0.4),
        (-2.9, 1.9),
        (0.3, 1.6),
        (2.4, -0.2),
        (3.4, -1.2),
        (3.9, 1.4),
    ):
        s.lantern(x, y, 0.5, p=3)
    s.ball_ = dict(at=[0, 0, zc], radius=R)
    s.blocks += [
        (1.6, -3.4, 0.7),
        (2.6, -3.3, 0.8),
        (2.1, -4.2, 0.8),
        (3.2, -3.6, 0.6),
        (1.2, -4.4, 0.6),
    ]
    s.forest(
        44,
        lambda X, Y, z, q, r: s.pine(X, Y, z, q * 0.95, r, snow="g3"),
        seed=12,
        hi=2.4,
        margin=0.95,
    )
    s.forest(14, s.rock, seed=6)
    s.emit(
        "snow",
        low=(-R, -R, zc - R * 0.6),
        high=(R, R, zc + R),
        inside=dict(at=(0, 0, zc), radius=R * 0.95),
        count=520,
    )
    s.smoke(3)
    s.done(
        "snow-globe",
        None,
        (-0.6, -0.7, 0.55),
        ("#ffd0b0", 1.0),
        ("#a8bcf8", "#a090b8", 0.8),
        dict(
            top="#2a2a5c",
            middle="#6a4a80",
            bottom="#e8a890",
            stars=70,
            glow="rgba(255, 200, 160, 0.22)",
        ),
        view=(14, 18),
        lamps=0.34,
        globe=dict(at=[0, 0, zc], radius=R),
    )

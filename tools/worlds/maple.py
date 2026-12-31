"""The old maple with its tree house, the covered bridge and a seat above the lake for the autumn island."""

from clearings import *


def tube(s, P, R, k, n=8, twist=0, cap=False):
    "bent trunk or branch through the points P with the radii R; k may be a list of colours"
    P = [np.array(p, float) for p in P]
    ks = k if isinstance(k, (list, tuple)) else [k]
    rings = []
    r = s.r_
    up = np.array([0, 0, 1.0])
    for i, (p, q) in enumerate(zip(P, R)):
        d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
        d /= np.linalg.norm(d)
        u = np.cross(d, up if abs(d[2]) < 0.93 else [1, 0, 0])
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        rings.append(
            [
                tuple(p + (u * math.cos(t) + v * math.sin(t)) * q * (1 + 0.07 * r.uniform(-1, 1)))
                for t in np.arange(n) * 2 * math.pi / n + twist * i
            ]
        )
    for i in range(len(P) - 1):
        c = (P[i] + P[i + 1]) / 2
        for j in range(n):
            a, b, e, f = (
                rings[i][j],
                rings[i][(j + 1) % n],
                rings[i + 1][(j + 1) % n],
                rings[i + 1][j],
            )
            K = s.m(ks[int(r.integers(len(ks)))])
            for t in ((a, b, e), (a, e, f)):
                m = np.cross(np.subtract(t[1], t[0]), np.subtract(t[2], t[0]))
                s.tri(*(t if m @ (np.mean(t, 0) - c) > 0 else (t[0], t[2], t[1])), K)
    if cap:
        s.poly(rings[-1], ks[0])


def maple(s, X, Y, z, seed=21):
    r = s.r_ = np.random.default_rng(seed)
    s.C.update(
        b1="#6d4b36",
        b2="#5e3f2d",
        b3="#7e5a42",
        m0="#a92e27",
        m1="#c43d29",
        m2="#d9552b",
        m3="#ea7a30",
        m4="#f3a03c",
        m5="#f8c455",
        pl="#a87850",
        pl2="#97693f",
        be="#5c3e2a",
        rs="#6b5a4d",
        rs2="#7a6858",
        rs3="#5d4d42",
        gw="#ffc66e",
        ro_="#d8c39a",
    )
    s.glow["gw"] = 2.6
    W = lambda a, d, h: (
        X + d * math.cos(math.radians(a)),
        Y + d * math.sin(math.radians(a)),
        z + h,
    )
    bark = ("b1", "b2", "b3", "b1")
    # ---- trunk with roots
    tube(
        s,
        [
            (X, Y, z - 0.35),
            (X, Y, z + 0.06),
            (X + 0.02, Y, z + 0.4),
            (X + 0.05, Y + 0.03, z + 1.0),
            (X - 0.02, Y + 0.05, z + 1.6),
            (X + 0.04, Y + 0.02, z + 2.15),
            (X + 0.02, Y + 0.05, z + 3.1),
        ],
        [0.74, 0.6, 0.43, 0.37, 0.35, 0.33, 0.2],
        bark,
        10,
        0.12,
    )
    for a in (12, 68, 128, 190, 246, 305):
        a += r.uniform(-12, 12)
        L = r.uniform(0.85, 1.2)
        tube(
            s,
            [
                W(a, 0.2, 0.42),
                W(a + 4, 0.5, 0.16),
                W(a + 10, 0.5 + L * 0.35, 0.03),
                W(a + 4, 0.5 + L * 0.75, -0.12),
            ],
            [0.24, 0.19, 0.12, 0.05],
            bark,
            6,
        )
    # ---- branches
    tips = []
    for a, d, h in (
        (22, 1.35, 3.3),
        (88, 1.4, 3.45),
        (150, 1.45, 3.25),
        (214, 1.35, 3.3),
        (282, 1.25, 3.5),
    ):
        a += r.uniform(-6, 6)
        tube(
            s,
            [W(a, 0.12, 1.95), W(a + 6, 0.55, 2.35), W(a - 3, 1.0, 2.7), W(a, d, h)],
            [0.23, 0.17, 0.12, 0.06],
            bark,
            6,
        )
        tips.append((a, d, h))
    sw = -52
    tube(
        s,
        [W(sw, 0.15, 1.72), W(sw + 4, 0.6, 1.98), W(sw, 1.15, 2.14), W(sw - 3, 1.8, 2.3)],
        [0.17, 0.13, 0.1, 0.05],
        bark,
        6,
    )
    # ---- crown: dark red below and inside, gold where the light falls
    B = []
    put = lambda a, d, h, R: B.append((*W(a, d, h), R))
    for a, d, h in tips:
        put(a, d * 0.98, h + 0.1, r.uniform(0.78, 0.9))
    for a in (55, 118, 182, 250, 318):
        put(a + r.uniform(-8, 8), 1.32, r.uniform(3.2, 3.4), r.uniform(0.62, 0.76))
    for a in (0, 36, 72, 108, 144, 180, 212, 336):
        put(a + r.uniform(-9, 9), r.uniform(1.78, 2.0), r.uniform(2.8, 3.15), r.uniform(0.4, 0.55))
    for a in (240, 265, 290, 315):
        put(a, 1.72, r.uniform(3.2, 3.35), r.uniform(0.4, 0.48))
    for a in (10, 82, 154, 226, 298):
        put(a + r.uniform(-9, 9), 0.78, r.uniform(3.97, 4.2), r.uniform(0.72, 0.84))
    for a in (48, 130, 205, 275, 345):
        put(a, 1.32, r.uniform(3.85, 4.05), r.uniform(0.46, 0.56))
    put(0, 0.05, 4.67, 0.78)
    put(130, 0.5, 4.8, 0.5)
    put(300, 0.55, 4.75, 0.52)
    put(sw - 3, 1.92, 2.58, 0.45)
    put(sw + 13, 1.8, 2.72, 0.445)
    tone = ("m0", "m1", "m2", "m3", "m4", "m5")
    for x, y, h, R in B:
        t = (h - z - 2.45) / 2.7 * 4.1
        a = r.random() * 6
        ca, sa = math.cos(a), math.sin(a)
        for T in ICO[1 if R > 0.44 else 0]:
            V = [
                (
                    x + R * (p[0] * ca - p[1] * sa) * (1 + 0.03),
                    y + R * (p[0] * sa + p[1] * ca) * (1 + 0.03),
                    h + R * 0.86 * p[2],
                )
                for p in T
            ]
            c = np.mean(V, 0)
            u = (
                t
                + 1.5 * (c[2] - h) / R
                + 0.55 * ((c[0] - x) - (c[1] - y)) / R * 0.5
                + r.normal() * 0.55
            )
            s.tri(*V, s.m(tone[int(np.clip(round(u), 0, 5))]))
    # ---- platform around the trunk with braces and a railing
    H = 1.36
    n = 12
    Ro = 1.02
    P = [W(360 * k / n + 15, Ro, 0)[:2] for k in range(n)]
    for k in range(n):
        a, b = P[k], P[(k + 1) % n]
        i0 = W(360 * k / n + 15, 0.3, 0)[:2]
        i1 = W(360 * (k + 1) / n + 15, 0.3, 0)[:2]
        K = s.m(("pl", "pl2")[k % 2])
        s.quad((*i0, z + H), (*a, z + H), (*b, z + H), (*i1, z + H), K)
        s.quad(
            (*i1, z + H - 0.06),
            (*b, z + H - 0.06),
            (*a, z + H - 0.06),
            (*i0, z + H - 0.06),
            s.m("be"),
        )
        s.quad(
            (*a, z + H - 0.07),
            (*b, z + H - 0.07),
            (*b, z + H + 0.01),
            (*a, z + H + 0.01),
            s.m("be"),
        )
        if k % 2 == 0:
            s.beam(
                W(360 * k / n + 15, 0.94, H - 0.06), W(360 * k / n + 15, 0.33, H - 0.72), 0.06, "be"
            )
    gap = (
        lambda k: abs((360 * (k + 0.5) / n + 15 - 196 + 180) % 360 - 180) < 20
    )  # the stairs arrive here
    for k in range(n):
        a, b = (*P[k], z + H), (*P[(k + 1) % n], z + H)
        s.beam(a, (*a[:2], z + H + 0.34), 0.045, "be")
        if gap(k):
            continue
        for h, w in ((0.32, 0.035), (0.17, 0.022)):
            s.beam((*a[:2], z + H + h), (*b[:2], z + H + h), w, "pl")
        for u in (0.33, 0.67):
            x, y = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
            s.beam((x, y, z + H), (x, y, z + H + 0.32), 0.02, "pl2")
    # ---- little house on the platform
    f = Frame(s, *W(-122, 0.64, 0)[:2], z + H, math.radians(-122 + 90))
    a, b, h = 0.34, 0.24, 0.46
    f.box(-a, -b, 0, 2 * a, 2 * b, h, "pl")
    for k in range(9):
        f.box(-a + k * 2 * a / 9 - 0.004, -b - 0.008, 0, 0.012, 2 * b + 0.016, h, "be")
    f.box(-a - 0.02, -b - 0.02, 0, 0.05, 0.05, h, "be")
    f.box(a - 0.03, -b - 0.02, 0, 0.05, 0.05, h, "be")
    f.box(-0.24, -b - 0.02, 0.16, 0.17, 0.03, 0.17, "gw")
    f.box(0.07, -b - 0.02, 0.16, 0.17, 0.03, 0.17, "gw")
    for x in (-0.24, 0.07):
        f.box(x - 0.025, -b - 0.03, 0.135, 0.22, 0.03, 0.03, "be")
        f.box(x - 0.025, -b - 0.03, 0.33, 0.22, 0.03, 0.03, "be")
        f.box(x + 0.075, -b - 0.03, 0.16, 0.02, 0.03, 0.17, "be")
        f.box(x - 0.02, -b - 0.09, 0.09, 0.21, 0.07, 0.05, "be")
        [
            f.ball(x + 0.01 + 0.06 * i, -b - 0.055, 0.155, 0.035, ("m4", "m1")[i % 2])
            for i in range(4)
        ]
    for sx in (-a, a):
        f.box(sx - (0.02 if sx < 0 else 0), -0.09, 0.15, 0.02, 0.18, 0.18, "gw")
    e = 0.13
    rh = 0.33
    yo = b + 0.12
    for o in (-1, 1):
        f.face(
            [
                (-a - e, o * yo, h - 0.1),
                (a + e, o * yo, h - 0.1),
                (a + e, 0, h + rh),
                (-a - e, 0, h + rh),
            ],
            "be",
            (0, -o * 0.5, -1),
        )
        [
            f.face(
                [
                    (-a - e, o * yo * (1 - i / 4), h - 0.05 + (rh + 0.1) * i / 4),
                    (a + e, o * yo * (1 - i / 4), h - 0.05 + (rh + 0.1) * i / 4),
                    (
                        a + e,
                        o * yo * (1 - (i + 1) / 4) - o * 0,
                        h - 0.02 + (rh + 0.1) * (i + 1) / 4,
                    ),
                    (-a - e, o * yo * (1 - (i + 1) / 4), h - 0.02 + (rh + 0.1) * (i + 1) / 4),
                ],
                ("rs", "rs2", "rs3")[i % 3],
                (0, o, 1),
            )
            for i in range(4)
        ]
    for sx in (-a, a):
        f.face([(sx, -b, h), (sx, b, h), (sx, 0, h + rh - 0.02)], "pl2", (sx, 0, 0))
    for sx in (-a - e, a + e):
        for o in (-1, 1):
            f.beam((sx, o * yo, h - 0.075), (sx, 0, h + rh + 0.01), 0.05, "be")
    f.box(-a - e - 0.02, -0.035, h + rh + 0.01, 2 * (a + e) + 0.04, 0.07, 0.03, "be")
    f.box(0.16, 0.05, h + 0.12, 0.09, 0.09, 0.32, "rs2")
    s.emit("smoke", at=f.p(0.205, 0.095, h + 0.5), count=8)
    # ---- winding stairs on posts
    a0, a1, N = 14, 198, 15
    Rs = 1.24
    for k in range(N):
        t = (k + 0.5) / N
        a = a0 + (a1 - a0) * t
        h = 0.1 + (H - 0.1) * (k + 1) / N
        w = abs(a1 - a0) / N * 0.56
        q = [
            W(a - w, Rs - 0.2, h)[:2],
            W(a - w, Rs + 0.2, h)[:2],
            W(a + w, Rs + 0.2, h)[:2],
            W(a + w, Rs - 0.2, h)[:2],
        ]
        m = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])
        q = q if m > 0 else q[::-1]
        K = s.m(("pl", "pl2")[k % 2])
        s.quad(*[(*v, z + h) for v in q], K)
        s.quad(*[(*v, z + h - 0.045) for v in q[::-1]], s.m("be"))
        for i in range(4):
            c, d = q[i], q[(i + 1) % 4]
            s.quad((*c, z + h - 0.045), (*d, z + h - 0.045), (*d, z + h), (*c, z + h), s.m("be"))
        s.beam(W(a, Rs + 0.19, h), W(a, Rs + 0.19, h + 0.3), 0.022, "be")
        if k:
            s.beam(W(pa, Rs + 0.19, ph + 0.3), W(a, Rs + 0.19, h + 0.3), 0.032, "pl")
            s.beam(W(pa, Rs, ph - 0.07), W(a, Rs, h - 0.07), 0.045, "be")
        if k % 3 == 2 and k < N - 1:
            s.beam(W(a, Rs + 0.12, h - 0.05), W(a, Rs + 0.12, -0.3), 0.05, "be")
        pa, ph = a, h
    # ---- swing
    x, y, h = W(sw - 1, 1.36, 2.17)
    ax = np.array([math.cos(math.radians(sw)), math.sin(math.radians(sw)), 0])
    n_ = np.array([-ax[1], ax[0], 0])
    with s.anim(
        "sway", at=(x, y, h), axis=[round(float(v), 3) for v in ax], degrees=13, seconds=3.4
    ):
        c = np.array([x, y, z + 0.48])
        for o in (-0.15, 0.15):
            s.beam(tuple(np.array([x, y, h]) + ax * o), tuple(c + ax * o), 0.018, "ro_")
        q = [
            tuple(c + ax * u * 0.2 + n_ * v * 0.085 + np.array([0, 0, w]))
            for w in (0, 0.03)
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        s.quad(*q[4:], s.m("pl"))
        s.quad(*q[:4][::-1], s.m("pl2"))
        [s.quad(q[i], q[(i + 1) % 4], q[4 + (i + 1) % 4], q[4 + i], s.m("pl2")) for i in range(4)]
    # ---- lanterns in the branches
    for a, d, h, l in (
        (-74, 1.62, 2.95, 0.6),
        (-30, 1.7, 2.75, 0.4),
        (20, 1.75, 2.7, 0.42),
        (-98, 1.72, 2.95, 0.5),
        (-146, 1.75, 2.75, 0.5),
        (165, 1.75, 2.7, 0.4),
        (70, 1.6, 2.8, 0.4),
    ):
        p = W(a, d, h)
        q = (p[0], p[1], p[2] - l)
        s.beam(p, q, 0.012, "be")
        s.cone(*q, 0.07, -0.02, "be", 6, 0.03)
        s.cone(q[0], q[1], q[2] - 0.13, 0.045, 0.12, "gw", 6, 0.055)
        s.glows.append((q[0], q[1], q[2] - 0.07, 0.4, "#ffb45c"))
    s.lamps.append((*W(-60, 1.6, 2.0), 7, "#ffb45c"))
    s.lamps.append((*W(200, 1.6, 2.0), 5, "#ffb45c"))
    s.light(*f.p(0, -0.5, 0.25), 5, size=0.6)


def harvest(s, X, Y, ground, seed=8):
    "pumpkins, straw, fallen leaves and a long table under the maple"
    r = np.random.default_rng(seed)
    s.C.update(pum="#f0822e", pu2="#e06d24", st_="#6f7d3c", hay="#f0c860", ha2="#e0b44c")
    A = math.radians

    def pumpkin(x, y, R, k="pum"):
        h = ground(x, y)
        for i in range(7):
            a = i * 2 * math.pi / 7 + r.uniform(-0.1, 0.1)
            s.ball(
                x + R * 0.42 * math.cos(a),
                y + R * 0.42 * math.sin(a),
                h + R * 0.58,
                R * 0.62,
                k if i % 2 else "pu2",
                0,
                0.95,
            )
        s.cone(x, y, h + R * 1.0, R * 0.13, R * 0.42, "st_", 5, R * 0.07)

    for a, d, R in (
        (-98, 0.95, 0.17),
        (-86, 1.16, 0.1),
        (-112, 1.13, 0.12),
        (-14, 0.92, 0.14),
        (-24, 1.1, 0.09),
        (-134, 1.02, 0.13),
    ):
        pumpkin(X + d * math.cos(A(a)), Y + d * math.sin(A(a)), R)
    # long table with benches, straw bales
    f = Frame(s, X + 0.85, Y - 2.1, ground(X + 0.85, Y - 2.1), A(14))
    f.box(-0.55, -0.17, 0.27, 1.1, 0.34, 0.04, "pl")
    for x in (-0.42, 0.36):
        f.box(x, -0.13, -0.1, 0.06, 0.26, 0.37, "be")
    for o in (-1, 1):
        f.box(-0.5, o * 0.33 - 0.07, 0.14, 1.0, 0.14, 0.035, "pl2")
        [f.box(x, o * 0.33 - 0.05, -0.1, 0.05, 0.1, 0.24, "be") for x in (-0.4, 0.34)]
    f.ball(-0.3, 0, 0.36, 0.075, "pum", 0, 0.8)
    f.ball(-0.14, 0.05, 0.345, 0.045, "m1")
    f.ball(-0.06, -0.03, 0.345, 0.045, "m1")
    f.ball(0.02, 0.05, 0.345, 0.045, "m5")
    f.box(0.18, -0.05, 0.31, 0.09, 0.09, 0.12, "wh")
    f.cone(0.36, 0.03, 0.31, 0.05, 0.16, "gw", 6, 0.04)
    for x, y, w in ((-0.6, -1.45, 22), (-1.0, -1.16, -24)):
        g = Frame(s, X + x, Y + y, ground(X + x, Y + y), A(w))
        g.box(-0.2, -0.13, -0.05, 0.4, 0.26, 0.29, "hay")
        [g.box(u, -0.135, -0.05, 0.03, 0.27, 0.295, "ha2") for u in (-0.12, 0.09)]
    # leaves on the ground
    for _ in range(150):
        a, d = r.uniform(0, 2 * math.pi), 2.55 * math.sqrt(r.uniform(0.05, 1))
        x, y = X + d * math.cos(a), Y + d * math.sin(a)
        h = ground(x, y)
        if h != h or h < 0.02:
            continue
        w = r.uniform(0.05, 0.085)
        b = r.uniform(0, 6.28)
        P = [
            (x + w * q * math.cos(b + t), y + w * q * math.sin(b + t))
            for t, q in ((0, 1), (1.57, 0.55), (3.14, 1), (4.71, 0.55))
        ]
        P = [(u, v, ground(u, v) + 0.012) for u, v in P]
        if all(p[2] == p[2] for p in P):
            s.quad(*P, s.m(("m0", "m1", "m2", "m3", "m4", "m5")[int(r.integers(6))]))


def covered_bridge(s, X, Y, L, yaw, ground, water):
    "red bridge with walls and a roof; X, Y is its middle"
    s.C.update(
        rb="#b23a2c",
        rb2="#a03327",
        rb3="#bf4735",
        wt="#f4ead8",
        bd="#4c3527",
        sh="#564a44",
        sh2="#63564e",
        sh3="#4a3f3a",
        stn="#a0958c",
        stn2="#8d827a",
    )
    r = np.random.default_rng(4)
    w, h, rh = 0.42, 0.72, 0.36
    f = Frame(s, X, Y, 0, yaw)
    za = (
        max(ground(*f.p(-L / 2 - 0.1, 0)[:2]), ground(*f.p(L / 2 + 0.1, 0)[:2]), water + 0.34)
        + 0.05
    )
    f.z = za
    b = L / 2
    pick = lambda *k: k[int(r.integers(len(k)))]
    # stone banks, deck and girders
    for o in (-1, 1):
        f.box(
            o * b - (0 if o > 0 else 0.3) - (0.26 if o > 0 else -0.26),
            -w - 0.06,
            -0.75,
            0.3,
            2 * w + 0.12,
            0.7,
            "stn",
        )
        [
            f.box(
                o * (b - 0.12) - 0.17,
                -w - 0.09 + 0.24 * i,
                -0.4 + 0.16 * j,
                0.34,
                0.215,
                0.14,
                pick("stn", "stn2"),
            )
            for i in range(4)
            for j in range(2)
        ]
    for i in range(round(L / 0.12)):
        f.box(-b + i * 0.12, -w - 0.03, -0.05, 0.105, 2 * w + 0.06, 0.05, pick("pl", "pl2"))
    for o in (-1, 1):
        f.beam((-b, o * (w - 0.02), -0.09), (b, o * (w - 0.02), -0.09), 0.1, "bd")
    # walls of upright boards with three windows each
    n = round(L / 0.1)
    win = [(-0.30 * L, 0.2), (0, 0.2), (0.30 * L, 0.2)]
    for o in (-1, 1):
        for i in range(n):
            x0 = -b + i * L / n
            xm = x0 + L / n / 2
            hole = any(abs(xm - c) < d for c, d in win)
            k = pick("rb", "rb", "rb2", "rb3")
            y = o * w - (0.03 if o > 0 else 0)
            for q0, q1 in (((0, 0.27), (0.52, h)) if hole else ((0, h),)):
                f.box(x0 + 0.003, y, q0, L / n - 0.006, 0.03, q1 - q0, k)
        for c, d in win:
            y = o * (w + 0.012) - 0.02
            for g in (
                (c - d - 0.03, 0.24, 2 * d + 0.06, 0.035),
                (c - d - 0.03, 0.515, 2 * d + 0.06, 0.035),
                (c - d - 0.03, 0.24, 0.035, 0.3),
                (c + d - 0.005, 0.24, 0.035, 0.3),
            ):
                f.box(g[0], y, g[1], g[2], 0.04, g[3], "wt")
            f.beam((c - d, o * w, 0.27), (c + d, o * w, 0.52), 0.022, "wt")
            f.beam((c - d, o * w, 0.52), (c + d, o * w, 0.27), 0.022, "wt")
        f.box(-b, o * (w + 0.012) - 0.02, -0.02, L, 0.04, 0.05, "wt")
        f.box(-b, o * (w + 0.012) - 0.02, h - 0.03, L, 0.04, 0.05, "wt")
    # portals
    for o in (-1, 1):
        x = o * b
        y0 = w + 0.02
        for sy in (-1, 1):
            f.box(x - 0.03, sy * (w - 0.055) - 0.055, 0, 0.06, 0.11, h, "wt")
        f.face([(x, -y0, h), (x, y0, h), (x, 0, h + rh)], "rb", (o, 0, 0))
        f.face(
            [(x - o * 0.05, -y0, h), (x - o * 0.05, y0, h), (x - o * 0.05, 0, h + rh)],
            "rb2",
            (-o, 0, 0),
        )
        f.box(x - 0.03, -w, h - 0.09, 0.06, 2 * w, 0.09, "wt")
        for sy in (-1, 1):
            f.face(
                [
                    (x + o * 0.008, sy * (w - 0.11), h - 0.09),
                    (x + o * 0.008, sy * (w - 0.11), h - 0.26),
                    (x + o * 0.008, sy * (w - 0.27), h - 0.09),
                ],
                "wt",
                (o, 0, 0),
            )
        s.string(f.p(x + o * 0.05, 0, h - 0.13))
        f.beam((x, -w - 0.12, h - 0.09), (x, 0, h + rh + 0.03), 0.05, "wt")
        f.beam((x, w + 0.12, h - 0.09), (x, 0, h + rh + 0.03), 0.05, "wt")
    # shingles
    e = 0.13
    yo = w + 0.15
    for o in (-1, 1):
        f.face(
            [
                (-b - e, o * yo, h - 0.1),
                (b + e, o * yo, h - 0.1),
                (b + e, 0, h + rh),
                (-b - e, 0, h + rh),
            ],
            "bd",
            (0, -o * 0.4, -1),
        )
        for i in range(5):
            u0, u1 = i / 5, (i + 1) / 5
            for j in range(9):
                x0, x1 = -b - e + (L + 2 * e) * j / 9, -b - e + (L + 2 * e) * (j + 1) / 9
                f.face(
                    [
                        (x0, o * yo * (1 - u0), h - 0.06 + (rh + 0.12) * u0),
                        (x1, o * yo * (1 - u0), h - 0.06 + (rh + 0.12) * u0),
                        (x1, o * yo * (1 - u1), h - 0.02 + (rh + 0.1) * u1),
                        (x0, o * yo * (1 - u1), h - 0.02 + (rh + 0.1) * u1),
                    ],
                    pick("sh", "sh2", "sh3"),
                    (0, o, 1),
                )
    f.box(-b - e - 0.02, -0.04, h + rh + 0.05, L + 2 * e + 0.04, 0.08, 0.035, "bd")
    s.lamps.append((*f.p(0, 0, 0.5), 5, "#ffb45c"))
    # small ramps of boards on both sides
    for o in (-1, 1):
        g = ground(*f.p(o * (b + 0.42), 0)[:2]) - za + 0.02
        for i in range(4):
            t0, t1 = i / 4, (i + 0.86) / 4
            x0, x1 = o * (b + 0.42 * t0), o * (b + 0.42 * t1)
            f.face(
                [
                    (x0, -w + 0.05, g * t0),
                    (x1, -w + 0.05, g * t1),
                    (x1, w - 0.05, g * t1),
                    (x0, w - 0.05, g * t0),
                ],
                pick("pl", "pl2"),
                (0, 0, 1),
            )
    return f


def flagstones(s, P, ground, ks=("stn", "stn2"), seed=6, gap=0.3, R=(0.1, 0.145)):
    "single flat stones that lead across the meadow"
    r = np.random.default_rng(seed)
    q = smooth(P, 10)
    d = cum(q)
    n = int(d[-1] / gap)
    for i in range(n + 1):
        x, y = [np.interp(i * gap, d, q[:, j]) for j in (0, 1)]
        x += r.uniform(-0.05, 0.05)
        y += r.uniform(-0.05, 0.05)
        w = r.uniform(*R)
        o = r.uniform(0, 6)
        V = [
            (
                x + w * r.uniform(0.85, 1.12) * math.cos(o + k * 1.0472),
                y + w * r.uniform(0.85, 1.12) * math.sin(o + k * 1.0472),
            )
            for k in range(6)
        ]
        h = [ground(*v) for v in V] + [ground(x, y)]
        if any(v != v for v in h):
            continue
        h = max(h) * 0.6 + min(h) * 0.4 + 0.02
        k = ks[int(r.integers(len(ks)))]
        s.poly([(*v, h) for v in V], k)
        [
            s.quad(
                (*V[j], h - 0.14),
                (*V[(j + 1) % 6], h - 0.14),
                (*V[(j + 1) % 6], h),
                (*V[j], h),
                s.m(k),
            )
            for j in range(6)
        ]


def lake_seat(s, X, Y, yaw, z, ground, seed=2):
    "bench on its own level place with a low wall behind"
    r = np.random.default_rng(seed)
    s.bench(X, Y, yaw, z=z)
    f = Frame(s, X, Y, z, yaw)
    for i in range(9):
        a = math.radians(12 + i * 19.5)
        x, y = 0.62 * math.cos(a), 0.02 + 0.47 * math.sin(a)
        f.ball(
            x,
            y,
            0.04 + r.uniform(0, 0.04),
            r.uniform(0.085, 0.12),
            ("ro", "ro2", "ro3")[int(r.integers(3))],
            0,
            0.8,
        )
        if i % 2:
            f.ball(
                x * 0.98,
                y + 0.03,
                0.16,
                r.uniform(0.07, 0.09),
                ("ro", "ro2")[int(r.integers(2))],
                0,
                0.75,
            )
    # trees that shade the seat
    for x, y, q, k in ((-0.86, 0.42, 1.25, "t2"), (0.8, 0.62, 1.05, "t3")):
        X_, Y_, _ = f.p(x, y)
        h = ground(X_, Y_)
        s.cone(X_, Y_, h - 0.15, 0.075 * q, 0.85 * q, "tk", 5, 0.05)
        [
            s.ball(X_ + u * q, Y_ + v * q, h + w * q, R * q, k, 1 if R > 0.3 else 0)
            for u, v, w, R in (
                (0, 0, 0.84, 0.42),
                (0.24, -0.12, 0.64, 0.28),
                (-0.22, 0.14, 0.68, 0.27),
                (0.02, 0.2, 0.98, 0.26),
            )
        ]
    return f
